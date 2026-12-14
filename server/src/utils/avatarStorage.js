import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const localAvatarDir = path.join(__dirname, '../../uploads/avatars');

const getBucket = () => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return null;
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'avatars',
  });
};

/**
 * Save uploaded avatar buffer persistently to MongoDB GridFS (survives ephemeral cloud restarts),
 * with local filesystem fallback when running without an active DB connection.
 */
export const saveAvatarBuffer = async ({ buffer, mimetype, originalname }) => {
  const ext = path.extname(originalname || '.png').toLowerCase() || '.png';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.png';
  const filename = `avatar-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;

  const bucket = getBucket();
  if (bucket) {
    await new Promise((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(filename, {
        contentType: mimetype || 'image/png',
        metadata: { originalname: path.basename(originalname || filename) },
      });
      Readable.from(buffer)
        .pipe(uploadStream)
        .on('error', reject)
        .on('finish', resolve);
    });
    return `/uploads/avatars/${filename}`;
  }

  // Fallback for offline/test environments without DB
  if (!fs.existsSync(localAvatarDir)) {
    fs.mkdirSync(localAvatarDir, { recursive: true });
  }
  await fs.promises.writeFile(path.join(localAvatarDir, filename), buffer);
  return `/uploads/avatars/${filename}`;
};

/**
 * Delete avatar from both MongoDB GridFS and local disk if present.
 */
export const deleteAvatarByPath = async (avatarWebPath) => {
  if (!avatarWebPath || !avatarWebPath.startsWith('/uploads/avatars/')) {
    return;
  }
  const safeName = path.basename(avatarWebPath);

  // Remove local copy if present
  const localPath = path.join(localAvatarDir, safeName);
  if (fs.existsSync(localPath)) {
    fs.unlink(localPath, () => {});
  }

  // Remove from MongoDB GridFS if connected
  const bucket = getBucket();
  if (bucket) {
    try {
      const files = await bucket.find({ filename: safeName }).toArray();
      await Promise.all(files.map((file) => bucket.delete(file._id)));
    } catch {
      // Non-fatal cleanup error
    }
  }
};

/**
 * Stream avatar from local disk (legacy) or MongoDB GridFS to HTTP response.
 */
export const serveAvatarMiddleware = async (req, res, next) => {
  const safeName = path.basename(req.params.filename || '');
  if (!safeName) {
    return res.status(404).json({ success: false, message: 'Avatar not found' });
  }

  // Cross-origin image embedding header for split Vercel/Render deployments
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'public, max-age=86400');

  // 1. Check local filesystem first (backward compatibility)
  const localPath = path.join(localAvatarDir, safeName);
  if (fs.existsSync(localPath)) {
    return res.sendFile(localPath);
  }

  // 2. Stream from MongoDB GridFS
  const bucket = getBucket();
  if (!bucket) {
    return res.status(404).json({ success: false, message: 'Avatar not found' });
  }

  try {
    const files = await bucket.find({ filename: safeName }).limit(1).toArray();
    if (!files || files.length === 0) {
      return res.status(404).json({ success: false, message: 'Avatar not found' });
    }

    const fileDoc = files[0];
    res.setHeader('Content-Type', fileDoc.contentType || 'image/png');
    const downloadStream = bucket.openDownloadStream(fileDoc._id);
    downloadStream.on('error', (err) => next(err));
    return downloadStream.pipe(res);
  } catch (err) {
    return next(err);
  }
};
