const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { protect } = require('../middleware/auth');
const {
  uploadDocument,
  getMyDocuments,
  getDocumentById,
  deleteDocument,
  shareDocument,
  signDocument,
} = require('../controller/documentController');

/**
 * @swagger
 * tags:
 *   name: Documents
 *   description: Document upload, sharing and signing
 */

/**
 * @swagger
 * /api/documents:
 *   post:
 *     summary: Upload a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file, title]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               title:
 *                 type: string
 *                 example: Investment Agreement
 *     responses:
 *       201:
 *         description: Document uploaded successfully
 *       400:
 *         description: File type not allowed
 */

/**
 * @swagger
 * /api/documents:
 *   get:
 *     summary: Get all my documents
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of documents returned
 */

/**
 * @swagger
 * /api/documents/{id}:
 *   get:
 *     summary: Get a single document by ID
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID
 *     responses:
 *       200:
 *         description: Document returned
 *       404:
 *         description: Document not found
 */

/**
 * @swagger
 * /api/documents/{id}:
 *   delete:
 *     summary: Delete a document
 *     tags: [Documents]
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
 *         description: Document deleted
 *       403:
 *         description: Not authorized
 */

/**
 * @swagger
 * /api/documents/{id}/share:
 *   patch:
 *     summary: Share document with another user
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId]
 *             properties:
 *               userId:
 *                 type: string
 *                 example: 64abc123def456
 *     responses:
 *       200:
 *         description: Document shared successfully
 */

/**
 * @swagger
 * /api/documents/{id}/sign:
 *   patch:
 *     summary: Sign a document with signature
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [signatureUrl]
 *             properties:
 *               signatureUrl:
 *                 type: string
 *                 example: data:image/png;base64,iVBORw0KGgo...
 *     responses:
 *       200:
 *         description: Document signed successfully
 */

// ─── Multer Config ────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, unique + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('File type not allowed. Only PDF, JPG, PNG, DOC, DOCX.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
});

// ─── Routes ──────────────────────────────────────────────────
router.post('/', protect, upload.single('file'), uploadDocument);
router.get('/', protect, getMyDocuments);
router.get('/:id', protect, getDocumentById);
router.delete('/:id', protect, deleteDocument);
router.patch('/:id/share', protect, shareDocument);
router.patch('/:id/sign', protect, signDocument);

module.exports = router;