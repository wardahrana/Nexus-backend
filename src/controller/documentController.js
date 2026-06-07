const Document = require('../models/Document');
const User = require('../models/User');
const path = require('path');
const fs = require('fs');

// ─── Upload Document ───────────────────────────────────────────
const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { title } = req.body;

    const document = await Document.create({
      title: title || req.file.originalname,
      originalName: req.file.originalname,
      fileUrl: `/uploads/${req.file.filename}`,
      key: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id,
    });

    await document.populate('uploadedBy', 'name email');

    res.status(201).json({ message: 'Document uploaded successfully', document });
  } catch (err) {
    res.status(500).json({ message: 'Upload failed', error: err.message });
  }
};

// ─── Get My Documents ──────────────────────────────────────────
const getMyDocuments = async (req, res) => {
  try {
    const documents = await Document.find({
      $or: [
        { uploadedBy: req.user._id },
        { sharedWith: req.user._id },
      ],
    })
      .populate('uploadedBy', 'name email')
      .populate('sharedWith', 'name email')
      .sort({ createdAt: -1 });

    res.json({ documents });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch documents', error: err.message });
  }
};

// ─── Get Document By ID ────────────────────────────────────────
const getDocumentById = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('uploadedBy', 'name email')
      .populate('sharedWith', 'name email')
      .populate('signedBy', 'name email');

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const isOwner = document.uploadedBy._id.toString() === req.user._id.toString();
    const isShared = document.sharedWith.some(
      (u) => u._id.toString() === req.user._id.toString()
    );

    if (!isOwner && !isShared) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ document });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch document', error: err.message });
  }
};

// ─── Delete Document ───────────────────────────────────────────
const deleteDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (document.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the owner can delete this document' });
    }

    // Delete physical file from disk
    const filePath = path.join(__dirname, '../../uploads', document.key);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete signature file if exists
    if (document.signatureUrl) {
      const sigKey = document.signatureUrl.split('/uploads/')[1];
      if (sigKey) {
        const sigPath = path.join(__dirname, '../../uploads', sigKey);
        if (fs.existsSync(sigPath)) fs.unlinkSync(sigPath);
      }
    }

    await document.deleteOne();

    res.json({ message: 'Document deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete document', error: err.message });
  }
};

// ─── Share Document ────────────────────────────────────────────
const shareDocument = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'userId is required' });
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (document.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the owner can share this document' });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'Target user not found' });
    }

    const alreadyShared = document.sharedWith.some(
      (id) => id.toString() === userId
    );

    if (alreadyShared) {
      return res.status(400).json({ message: 'Already shared with this user' });
    }

    document.sharedWith.push(userId);
    await document.save();
    await document.populate('sharedWith', 'name email');

    res.json({ message: 'Document shared successfully', document });
  } catch (err) {
    res.status(500).json({ message: 'Failed to share document', error: err.message });
  }
};

// ─── Sign Document ─────────────────────────────────────────────
const signDocument = async (req, res) => {
  try {
    const { signatureImageBase64 } = req.body;

    if (!signatureImageBase64) {
      return res.status(400).json({ message: 'Signature image is required' });
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const isOwner = document.uploadedBy.toString() === req.user._id.toString();
    const isShared = document.sharedWith.some(
      (id) => id.toString() === req.user._id.toString()
    );

    if (!isOwner && !isShared) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Save base64 image as PNG file
    const base64Data = signatureImageBase64.replace(/^data:image\/png;base64,/, '');
    const sigFilename = `sig_${req.user._id}_${Date.now()}.png`;
    const sigPath = path.join(__dirname, '../../uploads', sigFilename);
    fs.writeFileSync(sigPath, base64Data, 'base64');

    document.signatureUrl = `/uploads/${sigFilename}`;
    document.signedBy = req.user._id;
    document.signedAt = new Date();
    await document.save();

    res.json({ message: 'Document signed successfully', document });
  } catch (err) {
    res.status(500).json({ message: 'Failed to sign document', error: err.message });
  }
};

module.exports = {
  uploadDocument,
  getMyDocuments,
  getDocumentById,
  deleteDocument,
  shareDocument,
  signDocument,
};