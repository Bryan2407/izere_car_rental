// ============================================================
// Augment Express Request to carry authenticated user info
// and raw body buffer for webhook signature verification
// ============================================================

import { AuthenticatedUser } from '../interfaces';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      file?: Express.Multer.File;
      files?: Express.Multer.File[];
      rawBody?: Buffer;
    }
  }
}
