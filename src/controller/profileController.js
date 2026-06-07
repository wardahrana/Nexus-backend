const EntrepreneurProfile = require('../models/EntrepreneurProfile');
const InvestorProfile = require('../models/InvestorProfile');

const getProfileModel = (role) => {
  return role === 'entrepreneur' ? EntrepreneurProfile : InvestorProfile;
};

const getMyProfile = async (req, res) => {
  try {
    const ProfileModel = getProfileModel(req.user.role);
    let profile = await ProfileModel.findOne({ user: req.user.id })
      .populate('user', 'name email role');

    if (!profile) {
      profile = await ProfileModel.create({ user: req.user.id });
      await profile.populate('user', 'name email role');
    }

    res.status(200).json({ success: true, data: profile });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateMyProfile = async (req, res) => {
  try {
    console.log('Request body:', JSON.stringify(req.body, null, 2)); 
    const ProfileModel = getProfileModel(req.user.role);

    const profile = await ProfileModel.findOneAndUpdate(
      { user: req.user.id },
      { $set: req.body },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'name email role');

    res.status(200).json({ success: true, data: profile });

  } catch (error) {
    console.log('Update error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPublicProfile = async (req, res) => {
  try {
    const { userId, role } = req.params;
    const ProfileModel = getProfileModel(role);

    const profile = await ProfileModel.findOne({ user: userId })
      .populate('user', 'name email role');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.status(200).json({ success: true, data: profile });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getMyProfile, updateMyProfile, getPublicProfile };