const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createPaymentIntent,
  handleWebhook,
  deposit,
  withdraw,
  transfer,
  getHistory,
  getBalance,
  searchEntrepreneurs,
} = require('../controller/transactionController');

/**
 * @swagger
 * tags:
 *   name: Transactions
 *   description: Wallet and payment routes
 */

/**
 * @swagger
 * /api/transactions/balance:
 *   get:
 *     summary: Get wallet balance
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Wallet balance returned
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/transactions/history:
 *   get:
 *     summary: Get transaction history
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *     responses:
 *       200:
 *         description: Transaction history returned
 */

/**
 * @swagger
 * /api/transactions/search-entrepreneurs:
 *   get:
 *     summary: Search entrepreneurs for transfer
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query (min 2 chars)
 *     responses:
 *       200:
 *         description: List of matching entrepreneurs
 */

/**
 * @swagger
 * /api/transactions/create-payment-intent:
 *   post:
 *     summary: Create Stripe payment intent for deposit
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 100
 *     responses:
 *       200:
 *         description: Client secret returned
 */

/**
 * @swagger
 * /api/transactions/deposit:
 *   post:
 *     summary: Deposit funds to wallet (mock)
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 500
 *               description:
 *                 type: string
 *                 example: Wallet deposit
 *     responses:
 *       201:
 *         description: Deposit successful
 */

/**
 * @swagger
 * /api/transactions/withdraw:
 *   post:
 *     summary: Withdraw funds from wallet
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 100
 *               description:
 *                 type: string
 *                 example: Withdrawal
 *     responses:
 *       201:
 *         description: Withdrawal successful
 *       400:
 *         description: Insufficient balance
 */

/**
 * @swagger
 * /api/transactions/transfer:
 *   post:
 *     summary: Transfer funds to entrepreneur (investor only)
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [recipientId, amount]
 *             properties:
 *               recipientId:
 *                 type: string
 *                 example: 64abc123def456
 *               amount:
 *                 type: number
 *                 example: 1000
 *               description:
 *                 type: string
 *                 example: Investment funding
 *     responses:
 *       201:
 *         description: Transfer successful
 *       400:
 *         description: Insufficient balance or invalid recipient
 *       403:
 *         description: Only investors can transfer
 */

router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);
router.get('/balance', protect, getBalance);
router.get('/history', protect, getHistory);
router.get('/search-entrepreneurs', protect, searchEntrepreneurs);
router.post('/create-payment-intent', protect, createPaymentIntent);
router.post('/deposit', protect, deposit);
router.post('/withdraw', protect, withdraw);
router.post('/transfer', protect, transfer);

module.exports = router;