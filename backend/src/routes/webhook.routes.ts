/**
 * @swagger
 * tags:
 *   name: Webhooks
 *   description: Incoming webhook endpoints (Meta WhatsApp Cloud API)
 */

import { Router } from 'express';
import webhookController from '../controllers/webhook.controller';

const router = Router();

/**
 * @swagger
 * /webhooks/whatsapp:
 *   get:
 *     tags: [Webhooks]
 *     summary: Meta webhook verification challenge
 *     description: >
 *       Called by Meta during webhook registration to verify ownership.
 *       Responds with the hub.challenge value if the verify token matches.
 *     security: []
 *     parameters:
 *       - in: query
 *         name: hub.mode
 *         required: true
 *         schema: { type: string, example: subscribe }
 *       - in: query
 *         name: hub.verify_token
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: hub.challenge
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Verification successful — returns hub.challenge
 *       403:
 *         description: Invalid verify token
 */
router.get('/whatsapp', (req, res) => webhookController.verify(req, res));

/**
 * @swagger
 * /webhooks/whatsapp:
 *   post:
 *     tags: [Webhooks]
 *     summary: Receive WhatsApp events from Meta
 *     description: >
 *       Receives delivery receipts, read receipts, and incoming message
 *       notifications from the Meta WhatsApp Cloud API.
 *       Validates the X-Hub-Signature-256 HMAC header before processing.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               object:
 *                 type: string
 *                 example: whatsapp_business_account
 *               entry:
 *                 type: array
 *     responses:
 *       200:
 *         description: Event received and acknowledged
 *       403:
 *         description: Invalid or missing HMAC signature
 */
router.post('/whatsapp', (req, res) => webhookController.handle(req, res));

export default router;
