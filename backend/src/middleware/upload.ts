// ============================================================
// Multer Upload Middleware
// Files are stored in memory and streamed directly to Cloudinary.
// ============================================================

import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_MB, MAX_VEHICLE_IMAGES } from '../constants';

// Use memory storage — no disk writes, stream directly to Cloudinary
const storage = multer.memoryStorage();

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void => {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed: ${ALLOWED_IMAGE_TYPES.join(', ')}`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_IMAGE_SIZE_MB * 1024 * 1024,
    files: MAX_VEHICLE_IMAGES,
  },
});

/** Single image upload (e.g. avatar, news featured image) */
export const uploadSingle = upload.single('image');

/** Multiple vehicle images */
export const uploadVehicleImages = upload.array('images', MAX_VEHICLE_IMAGES);
