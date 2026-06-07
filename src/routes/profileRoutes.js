const express = require('express');
const router = express.Router();
const { getMyProfile, updateMyProfile, getPublicProfile } = require('../controller/profileController');
const { protect } = require('../middleware/auth');
const User = require('../models/User');

/**
 * @swagger
 * tags:
 *   name: Profile
 *   description: User profile routes
 */

/**
 * @swagger
 * /api/profile/me:
 *   get:
 *     summary: Get my profile
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile returned successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/profile/me:
 *   put:
 *     summary: Update my profile
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bio:
 *                 type: string
 *                 example: Passionate entrepreneur
 *               location:
 *                 type: string
 *                 example: Karachi, Pakistan
 *               startupName:
 *                 type: string
 *                 example: TechNova
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */

/**
 * @swagger
 * /api/profile/search:
 *   get:
 *     summary: Search users by role and name/email
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         required: true
 *         schema:
 *           type: string
 *           enum: [entrepreneur, investor]
 *         description: Role to search
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search keyword (name or email)
 *     responses:
 *       200:
 *         description: List of matching users
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /api/profile/{role}/{userId}:
 *   get:
 *     summary: Get public profile of any user
 *     tags: [Profile]
 *     parameters:
 *       - in: path
 *         name: role
 *         required: true
 *         schema:
 *           type: string
 *           enum: [entrepreneur, investor]
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB user ID
 *     responses:
 *       200:
 *         description: Public profile returned
 *       404:
 *         description: Profile not found
 */

router.get('/me', protect, getMyProfile);
router.put('/me', protect, updateMyProfile);
router.get('/search', protect, async (req, res) => {
  const { role, q } = req.query;
  try {
    const users = await User.find({
      role,
      _id: { $ne: req.user._id }
    }).select('_id name email role');

    if (!q) return res.json({ success: true, data: users });

    const filtered = users.filter(u =>
      u.name.toLowerCase().includes(q.toLowerCase()) ||
      u.email.toLowerCase().includes(q.toLowerCase())
    );

    res.json({ success: true, data: filtered });
  } catch (err) {
    console.error('SEARCH ERROR:', err.name, err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:role/:userId', getPublicProfile);

module.exports = router;