// ============================================================
// Payment Controller
// ============================================================

import { Request, Response, NextFunction } from 'express';
import paymentService from '../services/payment.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';
import { param } from '../utils/paramHelpers';
import { InitiatePaymentInput } from '../validations/payment.validation';
import logger from '../utils/logger';

export class PaymentController {
  async initiate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as InitiatePaymentInput;
      const payment = await paymentService.initiatePayment(input);

      await createAuditLog({
        action: AUDIT_ACTIONS.PAYMENT_CREATED,
        req,
        targetId: payment._id,
        targetModel: 'Payment',
        details: { amount: payment.amount, method: payment.method },
      });

      sendSuccess(res, 201, 'Payment initiated. Awaiting customer confirmation.', {
        payment: {
          id: payment._id,
          transactionReference: payment.transactionReference,
          amount: payment.amount,
          currency: payment.currency,
          method: payment.method,
          status: payment.status,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async verify(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { transactionReference } = req.body as { transactionReference: string };
      const payment = await paymentService.verifyPayment(transactionReference);

      await createAuditLog({
        action: AUDIT_ACTIONS.PAYMENT_VERIFIED,
        req,
        targetId: payment._id,
        targetModel: 'Payment',
        details: { status: payment.status },
      });

      sendSuccess(res, 200, 'Payment status retrieved', { payment });
    } catch (err) {
      next(err);
    }
  }

  async mtnWebhook(req: Request, res: Response): Promise<void> {
    logger.info('MTN MoMo webhook received');
    res.status(200).json({ success: true, message: 'Webhook received' });
    paymentService.handleMtnWebhook(req.body as Record<string, unknown>).catch((err) => {
      logger.error('MTN webhook processing error:', err);
    });
  }

  async airtelWebhook(req: Request, res: Response): Promise<void> {
    logger.info('Airtel Money webhook received');
    res.status(200).json({ success: true, message: 'Webhook received' });
    paymentService.handleAirtelWebhook(req.body as Record<string, unknown>).catch((err) => {
      logger.error('Airtel webhook processing error:', err);
    });
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as {
        page?: string;
        limit?: string;
        sort?: string;
        order?: 'asc' | 'desc';
        status?: string;
        method?: string;
        bookingId?: string;
        customerId?: string;
      };
      const result = await paymentService.listPayments({
        page: query.page ? parseInt(query.page) : undefined,
        limit: query.limit ? parseInt(query.limit) : undefined,
        sort: query.sort,
        order: query.order,
        status: query.status,
        method: query.method,
        bookingId: query.bookingId,
        customerId: query.customerId,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payment = await paymentService.getPaymentById(param(req.params.id));
      sendSuccess(res, 200, 'Payment retrieved successfully', { payment });
    } catch (err) {
      next(err);
    }
  }
}

export default new PaymentController();
