// ============================================================
// Audit Logger Middleware Helper
// Call this inside controllers after a significant action.
// ============================================================

import { Request } from 'express';
import { Types } from 'mongoose';
import AuditLog from '../models/AuditLog.model';
import { AuditAction } from '../constants';
import logger from '../utils/logger';

interface AuditOptions {
  action: AuditAction;
  req: Request;
  targetId?: Types.ObjectId | string;
  targetModel?: string;
  details?: Record<string, unknown>;
}

/**
 * Creates an audit log entry. Fire-and-forget — never throws.
 */
export const createAuditLog = async (options: AuditOptions): Promise<void> => {
  try {
    if (!options.req.user) return;

    await AuditLog.create({
      action: options.action,
      performedBy: new Types.ObjectId(options.req.user.userId),
      targetId: options.targetId ? new Types.ObjectId(String(options.targetId)) : undefined,
      targetModel: options.targetModel,
      details: options.details,
      ipAddress: options.req.ip,
      userAgent: options.req.headers['user-agent'],
    });
  } catch (err) {
    // Log the failure but never let audit logging break the main flow
    logger.error('Failed to create audit log:', err);
  }
};
