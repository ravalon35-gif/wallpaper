const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadRoot = path.join(__dirname, '..', 'uploads');
const allowedTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime'
]);

for (const folder of ['images', 'videos']) {
  fs.mkdirSync(path.join(uploadRoot, folder), { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, file, callback) => {
    const folder = file.mimetype.startsWith('video/') ? 'videos' : 'images';
    callback(null, path.join(uploadRoot, folder));
  },
  filename: (_req, file, callback) => {
    callback(null, `${Date.now()}-${require('crypto').randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new Error('Choose a supported image or video format'));
    }
    return callback(null, true);
  }
}).single('file');

module.exports = (req, res, next) => {
  upload(req, res, (error) => {
    if (error) return res.status(400).json({ error: error.message });
    next();
  });
};
