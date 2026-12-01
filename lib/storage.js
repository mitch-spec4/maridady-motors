// File uploads: Vercel Blob in production (BLOB_READ_WRITE_TOKEN), local disk in development.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const DISK = path.join(__dirname, '../public/uploads');
const TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'application/pdf': '.pdf' };

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8e6, files: 20, fields: 80 },
  fileFilter: (req, f, cb) => cb(null, f.mimetype in TYPES), // anything else is silently dropped
});

async function save(file) {
  const name = crypto.randomUUID() + TYPES[file.mimetype];
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = require('@vercel/blob');
    return (await put('uploads/' + name, file.buffer, { access: 'public', contentType: file.mimetype })).url;
  }
  fs.mkdirSync(DISK, { recursive: true });
  fs.writeFileSync(path.join(DISK, name), file.buffer);
  return '/uploads/' + name;
}
const saveAll = files => Promise.all((files || []).map(save));

module.exports = { upload, save, saveAll };
