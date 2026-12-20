const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const SiteContent = require('../models/SiteContent');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const VALID_SLOTS = new Set(['resume', 'blank_cv']);
const MAX_PDF_SIZE = 15 * 1024 * 1024; // 15MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_SIZE },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.mimetype !== 'application/pdf' || ext !== '.pdf') {
      return cb(new Error('Only PDF files (.pdf) are allowed.'));
    }
    cb(null, true);
  },
});

function isPdfBuffer(buffer) {
  if (!buffer || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

function getSlotKeys(slot) {
  return {
    url: `${slot}_url`,
    name: `${slot}_name`,
    size: `${slot}_size`,
    updatedAt: `${slot}_updated_at`,
  };
}

function safeRemoveUploadedFile(fileUrl) {
  if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('/uploads/')) {
    return;
  }
  const filename = path.basename(fileUrl);
  if (!filename || filename === '.' || filename === '..') return;
  const resolvedDir = path.resolve(UPLOAD_DIR);
  const resolvedTarget = path.resolve(UPLOAD_DIR, filename);
  if (!resolvedTarget.startsWith(resolvedDir + path.sep)) return;
  if (fs.existsSync(resolvedTarget)) {
    fs.unlinkSync(resolvedTarget);
  }
}

async function getSlotData(slot) {
  const keys = getSlotKeys(slot);
  const docs = await SiteContent.find({
    section: 'documents',
    key: { $in: Object.values(keys) },
  });
  const map = {};
  for (const doc of docs) {
    map[doc.key] = doc.values?.en;
  }
  const url = map[keys.url];
  return {
    slot,
    url: url === undefined ? null : url,
    originalName: map[keys.name] || '',
    size: map[keys.size] ? Number(map[keys.size]) : null,
    updatedAt: map[keys.updatedAt] || null,
  };
}

async function setSlotField(key, value) {
  const str = value === null || value === undefined ? '' : String(value);
  await SiteContent.findOneAndUpdate(
    { section: 'documents', key },
    { $set: { values: { en: str, mr: str, hi: str, de: str } } },
    { upsert: true, new: true }
  );
}

// Public: fetch current metadata for both resume and blank_cv slots
router.get('/', async (req, res) => {
  try {
    const [resume, blank_cv] = await Promise.all([
      getSlotData('resume'),
      getSlotData('blank_cv'),
    ]);
    res.json({ resume, blank_cv });
  } catch (err) {
    console.error('Failed to load documents metadata:', err);
    res.status(500).json({ error: 'Failed to load documents.' });
  }
});

// Admin: upload or replace PDF for a slot ('resume' or 'blank_cv')
router.post('/:slot', requireAdmin, upload.single('file'), async (req, res) => {
  const { slot } = req.params;
  if (!VALID_SLOTS.has(slot)) {
    return res.status(400).json({ error: 'Invalid document type.' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'Please select a PDF file to upload.' });
  }
  if (!isPdfBuffer(req.file.buffer)) {
    return res.status(400).json({ error: 'Uploaded file is not a valid PDF document.' });
  }

  let newFilePath = null;
  try {
    const previous = await getSlotData(slot);

    const unique = crypto.randomBytes(8).toString('hex');
    const filename = `${slot}-${Date.now()}-${unique}.pdf`;
    newFilePath = path.join(UPLOAD_DIR, filename);
    fs.writeFileSync(newFilePath, req.file.buffer);

    const safeOriginalName = path.basename(req.file.originalname || `${slot}.pdf`);
    const url = `/uploads/${filename}`;
    const updatedAt = new Date().toISOString();
    const keys = getSlotKeys(slot);

    await Promise.all([
      setSlotField(keys.url, url),
      setSlotField(keys.name, safeOriginalName),
      setSlotField(keys.size, req.file.size),
      setSlotField(keys.updatedAt, updatedAt),
    ]);

    // Clean up previously uploaded file only after DB update succeeds
    if (previous.url && previous.url !== url) {
      safeRemoveUploadedFile(previous.url);
    }

    res.json({
      slot,
      url,
      originalName: safeOriginalName,
      size: req.file.size,
      updatedAt,
    });
  } catch (err) {
    if (newFilePath && fs.existsSync(newFilePath)) {
      try {
        fs.unlinkSync(newFilePath);
      } catch {
        // ignore cleanup error
      }
    }
    console.error('PDF upload error:', err);
    res.status(500).json({ error: 'Failed to save PDF file.' });
  }
});

// Admin: delete uploaded PDF for a slot ('resume' or 'blank_cv')
router.delete('/:slot', requireAdmin, async (req, res) => {
  const { slot } = req.params;
  if (!VALID_SLOTS.has(slot)) {
    return res.status(400).json({ error: 'Invalid document type.' });
  }

  try {
    const previous = await getSlotData(slot);
    if (previous.url) {
      safeRemoveUploadedFile(previous.url);
    }

    const keys = getSlotKeys(slot);
    await Promise.all([
      setSlotField(keys.url, ''),
      setSlotField(keys.name, ''),
      setSlotField(keys.size, ''),
      setSlotField(keys.updatedAt, new Date().toISOString()),
    ]);

    res.json({
      slot,
      url: '',
      originalName: '',
      size: null,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('PDF delete error:', err);
    res.status(500).json({ error: 'Failed to delete PDF file.' });
  }
});

// Multer error handler
router.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ error: err.message || 'Upload failed.' });
  }
  next();
});

module.exports = router;
