import multer from 'multer';
import AppError from '../utils/AppError.js';

// Image File Filter
const imageFileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        'Invalid file type. Please upload an image file (JPEG, PNG, WebP, or GIF).',
        400
      ),
      false
    );
  }
};

// 1. Memory Storage for Contact Profile Pictures (persisted downstream to MongoDB GridFS)
export const uploadAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: imageFileFilter,
});

// 2. Memory Storage for CSV File Imports
const csvFilter = (req, file, cb) => {
  if (
    file.mimetype === 'text/csv' ||
    file.mimetype === 'application/vnd.ms-excel' ||
    file.originalname.endsWith('.csv')
  ) {
    cb(null, true);
  } else {
    cb(new AppError('Please upload a valid CSV file (.csv).', 400), false);
  }
};

export const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: csvFilter,
});
