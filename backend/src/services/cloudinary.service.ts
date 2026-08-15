// ============================================================
// Image Upload Service
//
// Uses Cloudinary when credentials are configured.
// Falls back to local disk storage (src/uploads/) in development
// when Cloudinary credentials are not set.
// ============================================================

import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { UploadApiResponse } from 'cloudinary';
import cloudinary from '../config/cloudinary';
import { IVehicleImage } from '../interfaces';
import { env } from '../config/env';
import logger from '../utils/logger';

// Ensure uploads directory exists
const UPLOADS_DIR = path.join(process.cwd(), 'src', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const useCloudinary = !!(
  env.CLOUDINARY_CLOUD_NAME &&
  env.CLOUDINARY_API_KEY &&
  env.CLOUDINARY_API_SECRET
);

if (!useCloudinary) {
  logger.warn('Cloudinary not configured — using local disk storage for images.');
}

export class CloudinaryService {
  /**
   * Uploads a buffer to Cloudinary (if configured) or local disk.
   */
  async uploadImage(
    buffer: Buffer,
    folder: string,
    publicIdPrefix?: string,
  ): Promise<{ url: string; publicId: string }> {
    if (useCloudinary) {
      return this._uploadToCloudinary(buffer, folder, publicIdPrefix);
    }
    return this._uploadToLocalDisk(buffer, publicIdPrefix);
  }

  // ── Cloudinary ──────────────────────────────────────────────────────────────
  private async _uploadToCloudinary(
    buffer: Buffer,
    folder: string,
    publicIdPrefix?: string,
  ): Promise<{ url: string; publicId: string }> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `izere-car-rental/${folder}`,
          public_id: publicIdPrefix ? `${publicIdPrefix}-${Date.now()}` : undefined,
          resource_type: 'image',
          transformation: [
            { quality: 'auto:good' },
            { fetch_format: 'auto' },
          ],
        },
        (error, result: UploadApiResponse | undefined) => {
          if (error || !result) {
            logger.error('Cloudinary upload error:', error);
            reject(new Error('Image upload to Cloudinary failed.'));
            return;
          }
          resolve({ url: result.secure_url, publicId: result.public_id });
        },
      );
      uploadStream.end(buffer);
    });
  }

  // ── Local disk fallback ─────────────────────────────────────────────────────
  private async _uploadToLocalDisk(
    buffer: Buffer,
    publicIdPrefix?: string,
  ): Promise<{ url: string; publicId: string }> {
    const filename = `${publicIdPrefix ?? 'img'}-${uuidv4()}.jpg`;
    const filePath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(filePath, buffer);

    // Public URL served by Express static middleware
    const url = `/uploads/${filename}`;
    logger.info(`Image saved locally: ${filename}`);
    return { url, publicId: filename };
  }

  // ── Delete ──────────────────────────────────────────────────────────────────
  async deleteImage(publicId: string): Promise<void> {
    if (useCloudinary) {
      try {
        await cloudinary.uploader.destroy(publicId);
      } catch (error) {
        logger.error(`Failed to delete Cloudinary image: ${publicId}`, error);
      }
    } else {
      // Delete local file
      try {
        const filePath = path.join(UPLOADS_DIR, publicId);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (error) {
        logger.error(`Failed to delete local image: ${publicId}`, error);
      }
    }
  }

  // ── Upload multiple vehicle images ──────────────────────────────────────────
  async uploadVehicleImages(
    files: Express.Multer.File[],
    vehicleId: string,
    existingImages: IVehicleImage[] = [],
  ): Promise<IVehicleImage[]> {
    const uploaded: IVehicleImage[] = [];

    for (const file of files) {
      const { url, publicId } = await this.uploadImage(
        file.buffer,
        'vehicles',
        vehicleId,
      );
      uploaded.push({ url, publicId, isPrimary: false });
    }

    const combined = [...existingImages, ...uploaded];

    // Ensure exactly one primary image
    const hasPrimary = combined.some((img) => img.isPrimary);
    if (!hasPrimary && combined.length > 0) {
      combined[0].isPrimary = true;
    }

    return combined;
  }

  async deleteImages(images: IVehicleImage[]): Promise<void> {
    await Promise.all(images.map((img) => this.deleteImage(img.publicId)));
  }
}

export default new CloudinaryService();
