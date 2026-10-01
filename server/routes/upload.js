const express = require('express');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const { requireAdmin } = require('../middleware/auth');

const fs = require('fs');
const sharp = require('sharp');

const router = express.Router();

// On Render, UPLOAD_DIR should point at the mounted persistent disk (e.g.
// /var/data/uploads) so uploaded files survive restarts/redeploys — the
// default here is only for local dev, where the repo's own uploads/ folder
// (which also ships the seed images) is fine to write into directly.
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');

const storage = multer.memoryStorage();

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
]);

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      return cb(new Error('Only image files are allowed.'));
    }
    cb(null, true);
  },
});

router.post('/', requireAdmin, upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }

  try {
    const unique = crypto.randomBytes(16).toString('hex');

    // If it's an SVG, we just save it directly without using sharp
    if (req.file.mimetype === 'image/svg+xml') {
      const filename = `${Date.now()}-${unique}.svg`;
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), req.file.buffer);
      return res.json({ url: `/uploads/${filename}` });
    }

    // For other images, compress and resize to WebP
    const filename = `${Date.now()}-${unique}.webp`;
    const outputPath = path.join(UPLOAD_DIR, filename);

    await sharp(req.file.buffer)
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(outputPath);

    res.json({ url: `/uploads/${filename}` });
  } catch (error) {
    console.error('Image processing error:', error);
    res.status(500).json({ error: 'Failed to process image.' });
  }
});

// Multer errors (e.g. file too large, bad type) land here instead of crashing.
router.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ error: err.message || 'Upload failed.' });
  }
  next();
});

module.exports = router;
