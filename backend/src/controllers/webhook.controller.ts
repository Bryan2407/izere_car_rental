// ============================================================
// Webhook Controller — WhatsApp (Meta Cloud API)
//
// GET  /api/v1/webhooks/whatsapp  — Meta hub verification challenge
// POST /api/v1/webhooks/whatsapp  — Incoming events (status updates,
//                                   incoming messages, delivery receipts)
//
// Security:
//   - GET: validates hub.verify_token against env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
//   - POST: validates X-Hub-Signature-256 HMAC against env.WHATSAPP_WEBHOOK_SECRET
//   - All unknown or invalid requests are rejected with 403
// ============================================================

import { Request, Response } from 'express';
import crypto from 'crypto';
import { env } from '../config/env';
import logger from '../utils/logger';
import whatsAppService from '../services/whatsapp.service';

// ---- Types for Meta webhook payload ----

interface MetaStatusUpdate {
  id: string;
  status: string;
  timestamp: string;
  recipient_id: string;
  errors?: Array<{ message: string; error_data?: { details: string } }>;
}

interface MetaWebhookEntry {
  id: string;
  changes: Array<{
    value: {
      messaging_product: string;
      metadata: { phone_number_id: string; display_phone_number: string };
      statuses?: MetaStatusUpdate[];
      messages?: unknown[];
    };
    field: string;
  }>;
}

interface MetaWebhookPayload {
  object: string;
  entry: MetaWebhookEntry[];
}

class WebhookController {
  /**
   * GET /api/v1/webhooks/whatsapp
   * Meta sends a verification request with a challenge token.
   * We confirm our verify_token and echo back the challenge.
   */
  verify(req: Request, res: Response): void {
    const mode = req.query['hub.mode'] as string;
    const token = req.query['hub.verify_token'] as string;
    const challenge = req.query['hub.challenge'] as string;

    if (mode === 'subscribe' && token === env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
      logger.info('[WhatsApp Webhook] Verification successful');
      res.status(200).send(challenge);
      return;
    }

    logger.warn('[WhatsApp Webhook] Verification failed — invalid token or mode');
    res.sendStatus(403);
  }

  /**
   * POST /api/v1/webhooks/whatsapp
   * Handles delivery receipts, read receipts, and incoming message events.
   *
   * Always responds 200 immediately (Meta requires this within 20 seconds).
   * Processing happens asynchronously.
   */
  async handle(req: Request, res: Response): Promise<void> {
    // ---- Validate HMAC signature ----
    if (!this.isValidSignature(req)) {
      logger.warn('[WhatsApp Webhook] Invalid signature — request rejected');
      res.sendStatus(403);
      return;
    }

    // Respond to Meta immediately — processing is async
    res.sendStatus(200);

    const body = req.body as MetaWebhookPayload;

    if (body.object !== 'whatsapp_business_account') {
      logger.warn('[WhatsApp Webhook] Unexpected object type:', body.object);
      return;
    }

    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;

        // ---- Process delivery/read status updates ----
        if (value.statuses && value.statuses.length > 0) {
          for (const status of value.statuses) {
            whatsAppService
              .handleStatusUpdate({
                id: status.id,
                status: status.status,
                timestamp: status.timestamp,
                errors: status.errors,
              })
              .catch((err) => {
                logger.error('[WhatsApp Webhook] Error processing status update:', err);
              });
          }
        }

        // ---- Log incoming messages (not handled yet) ----
        if (value.messages && value.messages.length > 0) {
          logger.info('[WhatsApp Webhook] Incoming message received (not processed):', {
            count: value.messages.length,
          });
        }
      }
    }
  }

  // ------------------------------------------------------------------
  // Private helpers
  // ------------------------------------------------------------------

  /**
   * Validates the X-Hub-Signature-256 header sent by Meta.
   * If WHATSAPP_WEBHOOK_SECRET is not set, validation is skipped in
   * development — a warning is logged.
   */
  private isValidSignature(req: Request): boolean {
    const secret = env.WHATSAPP_WEBHOOK_SECRET;

    if (!secret) {
      if (!env.isProduction) {
        logger.warn('[WhatsApp Webhook] WHATSAPP_WEBHOOK_SECRET not set — skipping signature validation (dev only)');
        return true;
      }
      logger.error('[WhatsApp Webhook] WHATSAPP_WEBHOOK_SECRET not set in production — rejecting request');
      return false;
    }

    const signature = req.headers['x-hub-signature-256'] as string | undefined;
    if (!signature) {
      logger.warn('[WhatsApp Webhook] Missing X-Hub-Signature-256 header');
      return false;
    }

    // req.body must be the raw buffer for HMAC verification.
    // express.json() replaces the raw body, so we use rawBody set by app.ts
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!rawBody) {
      logger.warn('[WhatsApp Webhook] rawBody not available — cannot verify signature');
      return !env.isProduction; // allow in dev, reject in prod
    }

    const expected = `sha256=${crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex')}`;

    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  }
}

export default new WebhookController();
