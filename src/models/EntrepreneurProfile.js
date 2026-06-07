const mongoose = require('mongoose');

const enterpreneurProfileSchema = new mongoose.Schema(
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
    startupName: {
      type: String,
      trim: true,
      default: '',
    },
    industry: {
      type: String,
      default: '',
    },
    fundingStage: {
      type: String,
      enum: ['idea', 'pre-seed', 'seed', 'series-a', 'series-b', 'growth', ''],
      default: '',
    },
    fundingNeeded: {
      type: Number,
      default: 0,
    },
    website: {
      type: String,
      default: '',
    },
    startupHistory: [
      {
        startupName: String,
        role: String,
        description: String,
        startYear: Number,
        endYear: Number,
      }
    ],
    preferences: {
      lookingFor: {
        type: String,
        default: '',
      },
      preferredIndustries: [String],
    },
    socialLinks: {
      linkedin: { type: String, default: '' },
      twitter: { type: String, default: '' },
      github: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EnterpreneurProfile', enterpreneurProfileSchema);