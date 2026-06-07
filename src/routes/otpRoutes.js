const express = require('express');
const router = express.Router();
const { sendOTP, verifyOTP } = require('../controller/otpController');

router.post('/send', sendOTP);
router.post('/verify', verifyOTP);
/**
 * @swagger
 * tags:
 *   name: OTP
 *   description: Two-factor authentication
 */

/**
 * @swagger
 * /api/otp/send:
 *   post:
 *     summary: Send OTP to user email
 *     tags: [OTP]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@gmail.com
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *       404:
 *         description: User not found
 */

/**
 * @swagger
 * /api/otp/verify:
 *   post:
 *     summary: Verify OTP and get JWT token
 *     tags: [OTP]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, otp]
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@gmail.com
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: OTP verified, JWT token returned
 *       400:
 *         description: Invalid or expired OTP
 */
module.exports = router;