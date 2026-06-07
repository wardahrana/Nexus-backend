const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  scheduleMeeting,
  getMyMeetings,
  getMeetingById,
  acceptMeeting,
  rejectMeeting,
  cancelMeeting,
  getPendingRequests,
  checkAvailability,
} = require('../controller/meetingController');

/**
 * @swagger
 * tags:
 *   name: Meetings
 *   description: Meeting scheduling and management
 */

/**
 * @swagger
 * /api/meetings:
 *   post:
 *     summary: Schedule a new meeting
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, recipient, startTime, endTime]
 *             properties:
 *               title:
 *                 type: string
 *                 example: Investment Discussion
 *               description:
 *                 type: string
 *                 example: Discussing Series A funding
 *               recipient:
 *                 type: string
 *                 example: 64abc123def456
 *               startTime:
 *                 type: string
 *                 example: "2026-06-10T10:00:00Z"
 *               endTime:
 *                 type: string
 *                 example: "2026-06-10T11:00:00Z"
 *     responses:
 *       201:
 *         description: Meeting scheduled successfully
 *       400:
 *         description: Validation error or time conflict
 */

/**
 * @swagger
 * /api/meetings:
 *   get:
 *     summary: Get all my meetings
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of meetings returned
 */

/**
 * @swagger
 * /api/meetings/pending:
 *   get:
 *     summary: Get all pending meeting requests
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of pending requests
 */

/**
 * @swagger
 * /api/meetings/availability:
 *   get:
 *     summary: Check a user's availability
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID to check availability for
 *       - in: query
 *         name: startTime
 *         required: true
 *         schema:
 *           type: string
 *         description: Start time ISO string
 *       - in: query
 *         name: endTime
 *         required: true
 *         schema:
 *           type: string
 *         description: End time ISO string
 *     responses:
 *       200:
 *         description: Availability status returned
 */

/**
 * @swagger
 * /api/meetings/{id}:
 *   get:
 *     summary: Get a single meeting by ID
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Meeting ID
 *     responses:
 *       200:
 *         description: Meeting returned
 *       404:
 *         description: Meeting not found
 */

/**
 * @swagger
 * /api/meetings/{id}/accept:
 *   patch:
 *     summary: Accept a meeting request
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Meeting accepted
 *       404:
 *         description: Meeting not found
 */

/**
 * @swagger
 * /api/meetings/{id}/reject:
 *   patch:
 *     summary: Reject a meeting request
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rejectionReason:
 *                 type: string
 *                 example: Schedule conflict
 *     responses:
 *       200:
 *         description: Meeting rejected
 */

/**
 * @swagger
 * /api/meetings/{id}/cancel:
 *   patch:
 *     summary: Cancel a meeting
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Meeting cancelled
 */

router.use(protect);

router.post('/', scheduleMeeting);
router.get('/', getMyMeetings);
router.get('/pending', getPendingRequests);
router.get('/availability', checkAvailability);
router.get('/:id', getMeetingById);
router.patch('/:id/accept', acceptMeeting);
router.patch('/:id/reject', rejectMeeting);
router.patch('/:id/cancel', cancelMeeting);

module.exports = router;