const crypto = require('crypto');
const path = require('path');
const Wallpaper = require('../models/wallpaperModel');
const LocalWallpaper = require('../models/localWallpaperModel');

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime'
];

function sendError(res, error) {
  const status = error.statusCode || 500;
  if (status >= 500) console.error(error);
  const message = status === 503 ? error.message : status >= 500 ? 'A server error occurred' : error.message;
  return res.status(status).json({ error: message });
}

function getId(req) {
  return req.params?.id || req.query?.id;
}

function isLocalMode() {
  return !process.env.VERCEL
    && !process.env.VERCEL_ENV
    && !process.env.DATABASE_URL
    && !process.env.BLOB_READ_WRITE_TOKEN;
}

exports.storageConfig = (_req, res) => {
  const storage = isLocalMode()
    ? 'local'
    : process.env.DATABASE_URL && process.env.BLOB_READ_WRITE_TOKEN
      ? 'cloud'
      : 'unconfigured';
  return res.json({ storage });
};

exports.list = async (req, res) => {
  try {
    const { type } = req.query;
    if (type && !['all', 'image', 'video'].includes(type)) {
      return res.status(400).json({ error: 'Type must be image or video' });
    }
    const model = isLocalMode() ? LocalWallpaper : Wallpaper;
    return res.json(await model.getAll(type));
  } catch (error) {
    return sendError(res, error);
  }
};

exports.getOne = async (req, res) => {
  try {
    const model = isLocalMode() ? LocalWallpaper : Wallpaper;
    const item = await model.getById(getId(req));
    if (!item) return res.status(404).json({ error: 'Not found' });
    return res.json(item);
  } catch (error) {
    return sendError(res, error);
  }
};

exports.create = async (req, res) => {
  try {
    if (isLocalMode()) {
      if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
      const isVideo = req.file.mimetype.startsWith('video/');
      const folder = isVideo ? 'videos' : 'images';
      const item = LocalWallpaper.create({
        title: req.body.title?.trim().slice(0, 60) || path.parse(req.file.originalname).name,
        type: isVideo ? 'video' : 'image',
        url: `/uploads/${folder}/${req.file.filename}`,
        downloadUrl: `/uploads/${folder}/${req.file.filename}`,
        size: req.file.size
      });
      return res.status(201).json(item);
    }

    const { url, title } = req.body || {};
    if (typeof url !== 'string' || typeof title !== 'string') {
      return res.status(400).json({ error: 'Uploaded file details are required' });
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      return res.status(400).json({ error: 'Invalid uploaded file URL' });
    }
    if (parsedUrl.protocol !== 'https:' || !parsedUrl.hostname.endsWith('.public.blob.vercel-storage.com')) {
      return res.status(400).json({ error: 'File must be uploaded to the configured Vercel Blob store' });
    }

    const { head } = require('@vercel/blob');
    let blob;
    try {
      blob = await head(url);
    } catch (error) {
      if (error.name === 'BlobNotFoundError') {
        return res.status(400).json({ error: 'Uploaded file was not found' });
      }
      throw error;
    }
    if (!blob.pathname.startsWith('wallpapers/')) {
      return res.status(400).json({ error: 'Invalid wallpaper storage path' });
    }
    if (!ALLOWED_TYPES.includes(blob.contentType)) {
      return res.status(400).json({ error: 'Unsupported image or video format' });
    }
    if (blob.size > MAX_FILE_SIZE) {
      return res.status(400).json({ error: 'File is larger than 100 MB' });
    }

    const item = await Wallpaper.create({
      title: title.trim().slice(0, 60) || path.parse(blob.pathname).name,
      type: blob.contentType.startsWith('video/') ? 'video' : 'image',
      url: blob.url,
      downloadUrl: blob.downloadUrl,
      pathname: blob.pathname,
      size: blob.size
    });
    return res.status(201).json(item);
  } catch (error) {
    return sendError(res, error);
  }
};

exports.uploadToken = async (req, res) => {
  try {
    if (isLocalMode()) {
      return res.status(400).json({ error: 'Use local upload endpoint during development' });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return res.status(503).json({ error: 'BLOB_READ_WRITE_TOKEN is not configured' });
    }
    const { handleUpload } = require('@vercel/blob/client');
    const body = req.body;
    if (body?.type === 'blob.generate-client-token') {
      const ip = req.headers['x-real-ip'] || req.ip || req.socket?.remoteAddress || 'unknown';
      const identity = Wallpaper.hashUploadIdentity(String(ip));
      const allowed = await Wallpaper.consumeUploadQuota(identity);
      if (!allowed) return res.status(429).json({ error: 'Upload limit reached. Try again tomorrow.' });
    }

    const response = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith('wallpapers/')) {
          throw new Error('Invalid upload path');
        }
        return {
          allowedContentTypes: ALLOWED_TYPES,
          maximumSizeInBytes: MAX_FILE_SIZE,
          addRandomSuffix: true
        };
      },
      onUploadCompleted: async () => {}
    });
    return res.json(response);
  } catch (error) {
    return sendError(res, error);
  }
};

exports.remove = async (req, res) => {
  try {
    if (isLocalMode()) {
      const item = LocalWallpaper.getById(getId(req));
      if (!item) return res.status(404).json({ error: 'Not found' });
      const uploadRoot = path.resolve(__dirname, '..', 'uploads');
      const filePath = path.resolve(uploadRoot, item.url.replace(/^\/uploads\//, ''));
      if (!filePath.startsWith(`${uploadRoot}${path.sep}`)) {
        return res.status(400).json({ error: 'Invalid wallpaper file path' });
      }
      const fs = require('fs');
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      LocalWallpaper.remove(item.id);
      return res.json({ success: true });
    }

    const configuredKey = process.env.WALLPAPER_ADMIN_KEY;
    const suppliedKey = req.get ? req.get('x-admin-key') : req.headers['x-admin-key'];
    if (!configuredKey) {
      return res.status(503).json({ error: 'Wallpaper deletion is not configured' });
    }
    const expected = Buffer.from(configuredKey);
    const supplied = Buffer.from(suppliedKey || '');
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
      return res.status(401).json({ error: 'Admin key required' });
    }

    const item = await Wallpaper.getById(getId(req));
    if (!item) return res.status(404).json({ error: 'Not found' });

    const { del } = require('@vercel/blob');
    await del(item.url);
    await Wallpaper.remove(item.id);
    return res.json({ success: true });
  } catch (error) {
    return sendError(res, error);
  }
};
