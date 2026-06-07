const express = require('express');
const router = express.Router();
const { signup, login, signupValidation, loginValidation } = require('../controller/authController');

router.post('/signup', signupValidation, signup);
router.post('/login', loginValidation, login);
/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication routes
 */

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, role]
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 example: john@gmail.com
 *               password:
 *                 type: string
 *                 example: Test123
 *               role:
 *                 type: string
 *                 enum: [entrepreneur, investor]
 *                 example: investor
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Validation error or user already exists
 */

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user (returns requiresOTP flag)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, role]
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@gmail.com
 *               password:
 *                 type: string
 *                 example: Test123
 *               role:
 *                 type: string
 *                 enum: [entrepreneur, investor]
 *     responses:
 *       200:
 *         description: Credentials verified, OTP sent
 *       400:
 *         description: Invalid credentials
 */

module.exports = router;