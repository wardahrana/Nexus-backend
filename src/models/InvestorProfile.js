const mongoose = require('mongoose');

const investorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    bio: {
      type: String,
      trim: true,
      default: '',
    },
    avatar: {
      type: String,
      default: '',
    },
    location: {
      type: String,
      default: '',
    },
    firm: {
      type: String,
      default: '',
    },
    designation: {
      type: String,
      default: '',
    },
    investmentRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
    },
    preferredStages: [
      {
        type: String,
        enum: ['idea', 'pre-seed', 'seed', 'series-a', 'series-b', 'growth'],
      }
    ],
    preferredIndustries: [String],
    investmentHistory: [
      {
        startupName: String,
        amount: Number,
        year: Number,
        outcome: String,
      }
    ],
    preferences: {
      lookingFor: {
        type: String,
        default: '',
      },
    },
    socialLinks: {
      linkedin: { type: String, default: '' },
      twitter: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InvestorProfile', investorProfileSchema);