const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Meeting title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },

    // Who sent the meeting request
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Who the meeting is requested with
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
    },

    endTime: {
      type: Date,
      required: [true, 'End time is required'],
    },

    // Duration in minutes (auto-calculated)
    duration: {
      type: Number,
    },

    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled'],
      default: 'pending',
    },

    // Optional: meeting link (Zoom, Google Meet, etc.)
    meetingLink: {
      type: String,
      trim: true,
    },

    // Notes added by either party
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },

    // Rejection reason
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [300, 'Rejection reason cannot exceed 300 characters'],
    },

    // Timestamps for status changes
    acceptedAt: Date,
    rejectedAt: Date,
    cancelledAt: Date,
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

meetingSchema.pre('save', async function () {
  if (this.startTime && this.endTime) {
    if (this.endTime <= this.startTime) {
      throw new Error('End time must be after start time');
    }
    this.duration = Math.round((this.endTime - this.startTime) / 60000);
  }
});
// ─── Index for fast conflict queries ─────────────────────────────────────────
meetingSchema.index({ requester: 1, startTime: 1, endTime: 1 });
meetingSchema.index({ recipient: 1, startTime: 1, endTime: 1 });
meetingSchema.index({ status: 1 });

// ─── Static: conflict detection ──────────────────────────────────────────────
// Checks if a user already has an accepted meeting that overlaps with the proposed slot
meetingSchema.statics.hasConflict = async function (userId, startTime, endTime, excludeMeetingId = null) {
  const query = {
    status: 'accepted',
    $or: [{ requester: userId }, { recipient: userId }],
    // Overlap condition: existing.start < new.end AND existing.end > new.start
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };

  if (excludeMeetingId) {
    query._id = { $ne: excludeMeetingId };
  }

  const conflict = await this.findOne(query).select('_id title startTime endTime');
  return conflict;
};

const Meeting = mongoose.model('Meeting', meetingSchema);
module.exports = Meeting;