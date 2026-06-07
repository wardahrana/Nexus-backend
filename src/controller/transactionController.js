const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Stripe = require('stripe');
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// ─── POST /api/transactions/create-payment-intent ─────────────────────────────
const createPaymentIntent = async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ message: 'Amount must be at least $1' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe uses cents
      currency: 'usd',
      metadata: {
        userId: req.user._id.toString(),
        type: 'deposit',
      },
    });

    // Create a pending transaction in DB
    const transaction = await Transaction.create({
      type: 'deposit',
      amount,
      status: 'pending',
      sender: req.user._id,
      stripePaymentIntentId: paymentIntent.id,
      description: 'Wallet deposit via Stripe',
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      transactionId: transaction._id,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create payment intent', error: err.message });
  }
};

// ─── POST /api/transactions/webhook ───────────────────────────────────────────
const handleWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature failed:', err.message);
    return res.status(400).json({ message: `Webhook Error: ${err.message}` });
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;

    try {
      const transaction = await Transaction.findOne({
        stripePaymentIntentId: paymentIntent.id,
      });

      if (transaction && transaction.status === 'pending') {
        transaction.status = 'completed';
        await transaction.save();

        // Credit wallet balance
        await User.findByIdAndUpdate(transaction.sender, {
          $inc: { walletBalance: transaction.amount },
        });

        console.log(`✅ Deposit confirmed: $${transaction.amount} for user ${transaction.sender}`);
      }
    } catch (err) {
      console.error('Webhook processing error:', err.message);
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const paymentIntent = event.data.object;

    try {
      await Transaction.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntent.id },
        {
          status: 'failed',
          failureReason: paymentIntent.last_payment_error?.message || 'Payment failed',
        }
      );
      console.log(`❌ Payment failed for intent: ${paymentIntent.id}`);
    } catch (err) {
      console.error('Webhook failed event error:', err.message);
    }
  }

  res.json({ received: true });
};

// ─── POST /api/transactions/deposit (mock — no Stripe, instant) ───────────────
const deposit = async (req, res) => {
  try {
    const { amount, description } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ message: 'Amount must be at least $1' });
    }

    const transaction = await Transaction.create({
      type: 'deposit',
      amount,
      status: 'completed',
      sender: req.user._id,
      description: description || 'Wallet deposit',
    });

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { walletBalance: amount },
    });

    const updated = await Transaction.findById(transaction._id).populate(
      'sender', 'name email'
    );

    res.status(201).json({ message: 'Deposit successful', transaction: updated });
  } catch (err) {
    res.status(500).json({ message: 'Deposit failed', error: err.message });
  }
};

// ─── POST /api/transactions/withdraw ──────────────────────────────────────────
const withdraw = async (req, res) => {
  try {
    const { amount, description } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ message: 'Amount must be at least $1' });
    }

    const user = await User.findById(req.user._id);
    if (user.walletBalance < amount) {
      return res.status(400).json({ message: 'Insufficient wallet balance' });
    }

    const transaction = await Transaction.create({
      type: 'withdraw',
      amount,
      status: 'completed',
      sender: req.user._id,
      description: description || 'Wallet withdrawal',
    });

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { walletBalance: -amount },
    });

    const updated = await Transaction.findById(transaction._id).populate(
      'sender', 'name email'
    );

    res.status(201).json({ message: 'Withdrawal successful', transaction: updated });
  } catch (err) {
    res.status(500).json({ message: 'Withdrawal failed', error: err.message });
  }
};

// ─── POST /api/transactions/transfer ──────────────────────────────────────────
const transfer = async (req, res) => {
  try {
    const { recipientId, amount, description } = req.body;

    if (req.user.role !== 'investor') {
      return res.status(403).json({ message: 'Only investors can transfer funds' });
    }

    if (!amount || amount < 1) {
      return res.status(400).json({ message: 'Amount must be at least $1' });
    }

    if (!recipientId) {
      return res.status(400).json({ message: 'Recipient is required' });
    }

    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot transfer to yourself' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: 'Recipient not found' });
    }

    if (recipient.role !== 'entrepreneur') {
      return res.status(400).json({ message: 'Transfers can only be made to entrepreneurs' });
    }

    const sender = await User.findById(req.user._id);
    if (sender.walletBalance < amount) {
      return res.status(400).json({ message: 'Insufficient wallet balance' });
    }

    const transaction = await Transaction.create({
      type: 'transfer',
      amount,
      status: 'completed',
      sender: req.user._id,
      recipient: recipientId,
      description: description || `Investment transfer to ${recipient.name}`,
    });

    await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: -amount } });
    await User.findByIdAndUpdate(recipientId, { $inc: { walletBalance: amount } });

    const updated = await Transaction.findById(transaction._id)
      .populate('sender', 'name email')
      .populate('recipient', 'name email');

    res.status(201).json({ message: 'Transfer successful', transaction: updated });
  } catch (err) {
    res.status(500).json({ message: 'Transfer failed', error: err.message });
  }
};

// ─── GET /api/transactions/history ────────────────────────────────────────────
const getHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = {
      $or: [{ sender: req.user._id }, { recipient: req.user._id }],
    };

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('sender', 'name email')
        .populate('recipient', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      transactions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch history', error: err.message });
  }
};

// ─── GET /api/transactions/balance ────────────────────────────────────────────
const getBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('walletBalance name');
    res.json({ walletBalance: user.walletBalance, name: user.name });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch balance', error: err.message });
  }
};
// ─── GET /api/transactions/search-entrepreneurs ───────────────────────────────
const searchEntrepreneurs = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json([]);

    const users = await User.find({
      role: 'entrepreneur',
      name: { $regex: q, $options: 'i' },
    }).select('_id name email').limit(10);

    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Search failed', error: err.message });
  }
};

module.exports = {
  createPaymentIntent,
  handleWebhook,
  deposit,
  withdraw,
  transfer,
  getHistory,
  getBalance,
  searchEntrepreneurs,
};