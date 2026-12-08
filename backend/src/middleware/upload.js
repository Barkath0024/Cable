const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const { AppError } = require('../utils/helpers');

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']);
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function createImageUploader(subFolder, allowSvg = false) {
  const uploadDir = path.resolve(__dirname, '../../uploads', subFolder);
  ensureDir(uploadDir);

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDir(uploadDir);
      cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const randomName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, randomName);
    },
  });

  const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mimeOk = ALLOWED_MIME.has(file.mimetype) && (allowSvg || file.mimetype !== 'image/svg+xml');
    const extOk = ALLOWED_EXT.has(ext) && (allowSvg || ext !== '.svg');
    if (!mimeOk || !extOk) {
      return cb(new AppError('Only valid image files (JPG, PNG, WEBP, GIF) are allowed', 400, 'INVALID_FILE_TYPE'));
    }
    return cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: env.maxUploadMb * 1024 * 1024,
      files: 3,
    },
  });
}

const complaintImageUpload = createImageUploader('complaints', false);
const channelLogoUpload = createImageUploader('logos', true);

module.exports = {
  complaintImageUpload,
  channelLogoUpload,
};
