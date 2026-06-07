const Meeting = require('../models/Meeting');
const User = require('../models/User');
// ─── Helper: format meeting for calendar library ──────────────────────────────
// Returns a calendar-friendly object compatible with FullCalendar / react-big-calendar
const formatForCalendar = (meeting) => ({
  id: meeting._id,
  title: meeting.title,
  start: meeting.startTime,
  end: meeting.endTime,
  status: meeting.status,
  description: meeting.description || '',
  meetingLink: meeting.meetingLink || '',
  duration: meeting.duration,
  requester: meeting.requester,
  recipient: meeting.recipient,
  notes: meeting.notes || '',
  // FullCalendar color coding by status
  backgroundColor:
    meeting.status === 'accepted'
      ? '#22c55e'
      : meeting.status === 'pending'
      ? '#f59e0b'
      : meeting.status === 'rejected'
      ? '#ef4444'
      : '#6b7280', // cancelled
  borderColor:
    meeting.status === 'accepted'
      ? '#16a34a'
      : meeting.status === 'pending'
      ? '#d97706'
      : meeting.status === 'rejected'
      ? '#dc2626'
      : '#4b5563',
});

// ─── @POST /api/meetings ──────────────────────────────────────────────────────
// Schedule a new meeting (requester → recipient)
const scheduleMeeting = async (req, res) => {
  try {
    const { title, description, recipientId, startTime, endTime, meetingLink, notes } = req.body;
    const requesterId = req.user._id;

    if (!title || !recipientId || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'title, recipientId, startTime, and endTime are required',
      });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (requesterId.toString() === recipientId.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot schedule a meeting with yourself' });
    }

    if (start < new Date()) {
      return res.status(400).json({ success: false, message: 'Meeting must be scheduled in the future' });
    }

    if (end <= start) {
      return res.status(400).json({ success: false, message: 'End time must be after start time' });
    }

    // ── Recipient exists check ──
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ success: false, message: 'Recipient not found' });
    }

    // ── Conflict checks ──
    const requesterConflict = await Meeting.hasConflict(requesterId, start, end);
    if (requesterConflict) {
      return res.status(409).json({
        success: false,
        message: 'You already have an accepted meeting during this time slot',
        conflict: { id: requesterConflict._id, title: requesterConflict.title },
      });
    }

    const recipientConflict = await Meeting.hasConflict(recipientId, start, end);
    if (recipientConflict) {
      return res.status(409).json({
        success: false,
        message: 'The other person already has an accepted meeting during this time slot',
        conflict: { id: recipientConflict._id, title: recipientConflict.title },
      });
    }

    // ── Create then populate (Mongoose v7 safe) ──
    const meeting = await Meeting.create({
      title,
      description,
      requester: requesterId,
      recipient: recipientId,
      startTime: start,
      endTime: end,
      meetingLink,
      notes,
    });

    await meeting.populate([
      { path: 'requester', select: 'name email role' },
      { path: 'recipient', select: 'name email role' },
    ]);

    return res.status(201).json({
      success: true,
      message: 'Meeting scheduled successfully',
      meeting: formatForCalendar(meeting),
    });

  } catch (err) {
    console.error('scheduleMeeting error:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid recipient ID — select a valid user from search' });
    }
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── @GET /api/meetings ───────────────────────────────────────────────────────
// Get all meetings for the logged-in user (both as requester and recipient)
const getMyMeetings = async (req, res) => {
  try {
    const userId = req.user._id;
    const { status, from, to } = req.query;

    const filter = {
      $or: [{ requester: userId }, { recipient: userId }],
    };

    // Optional status filter
    if (status) {
      const validStatuses = ['pending', 'accepted', 'rejected', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: `Invalid status. Valid: ${validStatuses.join(', ')}` });
      }
      filter.status = status;
    }

    // Optional date range filter (for calendar month view)
    if (from || to) {
      filter.startTime = {};
      if (from) filter.startTime.$gte = new Date(from);
      if (to) filter.startTime.$lte = new Date(to);
    }

    const meetings = await Meeting.find(filter)
      .populate('requester', 'name email role')
      .populate('recipient', 'name email role')
      .sort({ startTime: 1 });

    return res.status(200).json({
      success: true,
      count: meetings.length,
      // calendarEvents: array ready to plug into FullCalendar / react-big-calendar
      calendarEvents: meetings.map(formatForCalendar),
      meetings,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── @GET /api/meetings/:id ───────────────────────────────────────────────────
// Get a single meeting by ID
const getMeetingById = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate('requester', 'name email role')
      .populate('recipient', 'name email role');

    if (!meeting) {
      return res.status(404).json({ success: false, message: 'Meeting not found' });
    }

    // Only participants can view
    const userId = req.user._id.toString();
    if (meeting.requester._id.toString() !== userId && meeting.recipient._id.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this meeting' });
    }

    return res.status(200).json({ success: true, meeting, calendarEvent: formatForCalendar(meeting) });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

const acceptMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });

    if (meeting.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the recipient can accept this meeting' });
    }

    if (meeting.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot accept a meeting that is already ${meeting.status}`,
      });
    }

    // ✅ meetingLink check hatao — auto generate karo
    meeting.meetingLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/call/${meeting._id}`;

    // ── Conflict checks ──
    const requesterConflict = await Meeting.hasConflict(meeting.requester, meeting.startTime, meeting.endTime, meeting._id);
    if (requesterConflict) {
      return res.status(409).json({
        success: false,
        message: 'The requester now has a conflict at this time. Please reschedule.',
        conflict: requesterConflict,
      });
    }

    const recipientConflict = await Meeting.hasConflict(meeting.recipient, meeting.startTime, meeting.endTime, meeting._id);
    if (recipientConflict) {
      return res.status(409).json({
        success: false,
        message: 'You already have an accepted meeting at this time.',
        conflict: recipientConflict,
      });
    }

    meeting.status = 'accepted';
    meeting.acceptedAt = new Date();
    await meeting.save();

    await meeting.populate([
      { path: 'requester', select: 'name email role' },
      { path: 'recipient', select: 'name email role' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Meeting accepted',
      meeting,
      calendarEvent: formatForCalendar(meeting),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── @PATCH /api/meetings/:id/reject ─────────────────────────────────────────
// Recipient rejects the meeting (with optional reason)
const rejectMeeting = async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });

    // Only the recipient can reject
    if (meeting.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the recipient can reject this meeting' });
    }

    if (meeting.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot reject a meeting that is already ${meeting.status}`,
      });
    }

    meeting.status = 'rejected';
    meeting.rejectedAt = new Date();
    if (rejectionReason) meeting.rejectionReason = rejectionReason;
    await meeting.save();

    await meeting.populate([
      { path: 'requester', select: 'name email role' },
      { path: 'recipient', select: 'name email role' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Meeting rejected',
      meeting,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── @PATCH /api/meetings/:id/cancel ─────────────────────────────────────────
// Either party can cancel an accepted or pending meeting
const cancelMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });

    const userId = req.user._id.toString();
    const isParticipant =
      meeting.requester.toString() === userId || meeting.recipient.toString() === userId;

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this meeting' });
    }

    if (['rejected', 'cancelled'].includes(meeting.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a meeting that is already ${meeting.status}`,
      });
    }

    meeting.status = 'cancelled';
    meeting.cancelledAt = new Date();
    await meeting.save();

    return res.status(200).json({ success: true, message: 'Meeting cancelled', meeting });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── @GET /api/meetings/pending ──────────────────────────────────────────────
// Get all pending meeting requests for the logged-in user (as recipient)
const getPendingRequests = async (req, res) => {
  try {
    const meetings = await Meeting.find({
      recipient: req.user._id,
      status: 'pending',
    })
      .populate('requester', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: meetings.length, meetings });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── @GET /api/meetings/availability ─────────────────────────────────────────
// Check availability for a user in a time slot
// Query: ?userId=xxx&startTime=ISO&endTime=ISO
const checkAvailability = async (req, res) => {
  try {
    const { userId, startTime, endTime } = req.query;

    if (!userId || !startTime || !endTime) {
      return res.status(400).json({ success: false, message: 'userId, startTime, and endTime are required' });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start) || isNaN(end)) {
      return res.status(400).json({ success: false, message: 'Invalid date format' });
    }

    const conflict = await Meeting.hasConflict(userId, start, end);

    return res.status(200).json({
      success: true,
      available: !conflict,
      conflict: conflict
        ? { id: conflict._id, title: conflict.title, startTime: conflict.startTime, endTime: conflict.endTime }
        : null,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

module.exports = {
  scheduleMeeting,
  getMyMeetings,
  getMeetingById,
  acceptMeeting,
  rejectMeeting,
  cancelMeeting,
  getPendingRequests,
  checkAvailability,
};