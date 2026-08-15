// ============================================================
// Payment Service
// Integrates MTN MoMo and Airtel Money.
// CRITICAL: Never trust frontend payment status.
//           Always verify directly with the provider.
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import mongoose, { SortOrder, Types } from 'mongoose';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MongoFilter = Record<string, any>;
import Payment, { IPaymentDocument } from '../models/Payment.model';
import Booking from '../models/Booking.model';
import { notFound, badRequest, AppError } from '../utils/appError';
import { buildPagination } from '../utils/apiResponse';
import { ApiResponse } from '../interfaces';
import { PAYMENT_STATUS, PAYMENT_METHOD, BOOKING_STATUS } from '../constants';
import { env } from '../config/env';
import logger from '../utils/logger';
import { InitiatePaymentInput } from '../validations/payment.validation';
import whatsAppService from './whatsapp.service';

interface PaymentQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  status?: string;
  method?: string;
  bookingId?: string;
  customerId?: string;
}

export class PaymentService {
  // ---------------------------------------------------------------
  // MTN MoMo
  // ---------------------------------------------------------------

  /**
   * Obtains a new MTN MoMo access token.
   */
  private async getMtnAccessToken(): Promise<string> {
    const credentials = Buffer.from(
      `${env.MTN_MOMO_API_USER}:${env.MTN_MOMO_API_KEY}`,
    ).toString('base64');

    const response = await axios.post(
      `${env.MTN_MOMO_BASE_URL}/collection/token/`,
      {},
      {
        headers: {
          Authorization: `Basic ${credentials}`,
          'Ocp-Apim-Subscription-Key': env.MTN_MOMO_SUBSCRIPTION_KEY,
        },
      },
    );

    return response.data.access_token as string;
  }

  /**
   * Initiates an MTN MoMo payment request.
   * Returns the provider's external ID for status polling.
   */
  private async requestMtnPayment(
    amount: number,
    phoneNumber: string,
    referenceId: string,
  ): Promise<string> {
    const accessToken = await this.getMtnAccessToken();
    const externalId = uuidv4();

    await axios.post(
      `${env.MTN_MOMO_BASE_URL}/collection/v1_0/requesttopay`,
      {
        amount: String(amount),
        currency: 'RWF',
        externalId,
        payer: {
          partyIdType: 'MSISDN',
          partyId: phoneNumber.replace(/^\+/, ''),
        },
        payerMessage: 'Izere Car Rental Payment',
        payeeNote: `Booking ${referenceId}`,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Reference-Id': referenceId,
          'X-Target-Environment': env.MTN_MOMO_ENVIRONMENT,
          'Ocp-Apim-Subscription-Key': env.MTN_MOMO_SUBSCRIPTION_KEY,
          'Content-Type': 'application/json',
          'X-Callback-Url': env.MTN_MOMO_CALLBACK_URL,
        },
      },
    );

    return externalId;
  }

  /**
   * Checks the status of an MTN MoMo payment directly with the provider.
   * Returns 'SUCCESSFUL', 'FAILED', or 'PENDING'.
   */
  private async verifyMtnPayment(referenceId: string): Promise<string> {
    const accessToken = await this.getMtnAccessToken();

    const response = await axios.get(
      `${env.MTN_MOMO_BASE_URL}/collection/v1_0/requesttopay/${referenceId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Target-Environment': env.MTN_MOMO_ENVIRONMENT,
          'Ocp-Apim-Subscription-Key': env.MTN_MOMO_SUBSCRIPTION_KEY,
        },
      },
    );

    return response.data.status as string;
  }

  // ---------------------------------------------------------------
  // Airtel Money
  // ---------------------------------------------------------------

  /**
   * Obtains an Airtel Money access token.
   */
  private async getAirtelAccessToken(): Promise<string> {
    const response = await axios.post(
      `${env.AIRTEL_MONEY_BASE_URL}/auth/oauth2/token`,
      {
        client_id: env.AIRTEL_MONEY_CLIENT_ID,
        client_secret: env.AIRTEL_MONEY_CLIENT_SECRET,
        grant_type: 'client_credentials',
      },
      { headers: { 'Content-Type': 'application/json' } },
    );

    return response.data.access_token as string;
  }

  /**
   * Initiates an Airtel Money payment.
   */
  private async requestAirtelPayment(
    amount: number,
    phoneNumber: string,
    referenceId: string,
  ): Promise<string> {
    const accessToken = await this.getAirtelAccessToken();

    const response = await axios.post(
      `${env.AIRTEL_MONEY_BASE_URL}/merchant/v2/payments/`,
      {
        reference: referenceId,
        subscriber: {
          country: 'RW',
          currency: 'RWF',
          msisdn: phoneNumber.replace(/^\+/, ''),
        },
        transaction: {
          amount,
          country: 'RW',
          currency: 'RWF',
          id: referenceId,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-Country': 'RW',
          'X-Currency': 'RWF',
        },
      },
    );

    return response.data.data?.transaction?.id as string;
  }

  /**
   * Verifies an Airtel Money transaction status directly with Airtel.
   * Returns 'TS' (success), 'TF' (failed), or 'TP' (pending).
   */
  private async verifyAirtelPayment(transactionId: string): Promise<string> {
    const accessToken = await this.getAirtelAccessToken();

    const response = await axios.get(
      `${env.AIRTEL_MONEY_BASE_URL}/standard/v1/payments/${transactionId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Country': 'RW',
          'X-Currency': 'RWF',
        },
      },
    );

    return response.data.data?.transaction?.status as string;
  }

  // ---------------------------------------------------------------
  // Public Service Methods
  // ---------------------------------------------------------------

  /**
   * Initiates a payment for a booking.
   * Creates a PENDING payment record and triggers the mobile money request.
   */
  async initiatePayment(input: InitiatePaymentInput): Promise<IPaymentDocument> {
    const booking = await Booking.findById(input.bookingId).populate('customer');
    if (!booking) throw notFound('Booking');

    if (
      booking.status === BOOKING_STATUS.COMPLETED ||
      booking.status === BOOKING_STATUS.CANCELLED
    ) {
      throw badRequest('Cannot process payment for a completed or cancelled booking');
    }

    const referenceId = uuidv4();
    let providerReference: string | undefined;

    try {
      if (input.method === PAYMENT_METHOD.MTN_MOMO) {
        providerReference = await this.requestMtnPayment(
          input.amount,
          input.phoneNumber,
          referenceId,
        );
      } else if (input.method === PAYMENT_METHOD.AIRTEL_MONEY) {
        providerReference = await this.requestAirtelPayment(
          input.amount,
          input.phoneNumber,
          referenceId,
        );
      }
    } catch (err) {
      logger.error('Mobile money request failed:', err);
      throw new AppError('Mobile money payment initiation failed. Please try again.', 502);
    }

    // Extract customer ID whether populated or not
    const customerId =
      typeof booking.customer === 'object' && booking.customer !== null && '_id' in booking.customer
        ? (booking.customer as { _id: Types.ObjectId })._id
        : booking.customer;

    const payment = await Payment.create({
      booking: input.bookingId,
      customer: customerId,
      amount: input.amount,
      currency: 'RWF',
      method: input.method,
      status: PAYMENT_STATUS.PROCESSING,
      transactionReference: referenceId,
      providerReference,
      phoneNumber: input.phoneNumber,
    });

    return payment;
  }

  /**
   * Verifies a payment status DIRECTLY with the mobile money provider.
   * Never trusts frontend-reported status.
   * Updates the payment and booking records accordingly.
   */
  async verifyPayment(transactionReference: string): Promise<IPaymentDocument> {
    const payment = await Payment.findOne({ transactionReference });
    if (!payment) throw notFound('Payment');

    if (payment.status === PAYMENT_STATUS.COMPLETED) {
      return payment; // Already verified, idempotent
    }

    let providerStatus: string;

    try {
      if (payment.method === PAYMENT_METHOD.MTN_MOMO) {
        providerStatus = await this.verifyMtnPayment(transactionReference);
      } else {
        providerStatus = await this.verifyAirtelPayment(
          payment.providerReference ?? transactionReference,
        );
      }
    } catch (err) {
      logger.error('Payment verification failed:', err);
      throw new AppError('Could not verify payment with provider. Please try again.', 502);
    }

    // Map provider status to our internal status
    const isSuccess =
      providerStatus === 'SUCCESSFUL' || providerStatus === 'TS';
    const isFailed =
      providerStatus === 'FAILED' || providerStatus === 'TF';

    if (isSuccess) {
      const updated = await Payment.findByIdAndUpdate(
        payment._id,
        {
          status: PAYMENT_STATUS.COMPLETED,
          paymentDate: new Date(),
          verifiedAt: new Date(),
        },
        { new: true },
      );

      // Auto-confirm booking on successful payment — also reserves the vehicle
      const booking = await Booking.findById(payment.booking);
      if (booking && booking.status === BOOKING_STATUS.PENDING) {
        await Booking.findByIdAndUpdate(payment.booking, {
          status: BOOKING_STATUS.CONFIRMED,
        });
        // Reserve the vehicle so it cannot be double-booked
        await (await import('../models/Vehicle.model')).default.findByIdAndUpdate(
          booking.vehicle,
          { status: 'reserved' },
        );
      }

      logger.info(`Payment verified successfully: ${transactionReference}`);

      // ---- Send WhatsApp booking confirmation (fire-and-forget) ----
      // WhatsApp failure must never cancel or affect the confirmed booking.
      whatsAppService
        .sendBookingConfirmation(payment.booking, payment._id as Types.ObjectId)
        .catch((err) => {
          logger.error('WhatsApp booking confirmation failed (non-blocking):', err);
        });

      return updated!;
    }

    if (isFailed) {
      const updated = await Payment.findByIdAndUpdate(
        payment._id,
        { status: PAYMENT_STATUS.FAILED },
        { new: true },
      );
      return updated!;
    }

    // Still pending
    return payment;
  }

  /**
   * Handles incoming webhook from MTN MoMo.
   * IMPORTANT: Always re-verify with the provider — never trust the webhook alone.
   */
  async handleMtnWebhook(payload: Record<string, unknown>): Promise<void> {
    logger.info('MTN MoMo webhook received', { payload });

    const referenceId = payload.referenceId as string | undefined;
    if (!referenceId) return;

    // Asynchronously re-verify with MTN
    this.verifyPayment(referenceId).catch((err) => {
      logger.error('Async MTN webhook re-verification failed:', err);
    });
  }

  /**
   * Handles incoming webhook from Airtel Money.
   */
  async handleAirtelWebhook(payload: Record<string, unknown>): Promise<void> {
    logger.info('Airtel webhook received', { payload });

    const transactionId = (payload.transaction as { id?: string } | undefined)?.id;
    if (!transactionId) return;

    const payment = await Payment.findOne({ providerReference: transactionId });
    if (!payment) return;

    this.verifyPayment(payment.transactionReference ?? '').catch((err) => {
      logger.error('Async Airtel webhook re-verification failed:', err);
    });
  }

  /**
   * Returns a paginated list of payments.
   */
  async listPayments(query: PaymentQuery): Promise<ApiResponse<IPaymentDocument[]>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const filter: MongoFilter = {};
    if (query.status) filter.status = query.status;
    if (query.method) filter.method = query.method;
    if (query.bookingId) filter.booking = query.bookingId;
    if (query.customerId) filter.customer = query.customerId;

    const sortOrder: SortOrder = query.order === 'asc' ? 1 : -1;
    const sortField = query.sort ?? 'createdAt';

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate('booking', 'bookingCode startDate endDate')
        .populate('customer', 'firstName lastName phone')
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit),
      Payment.countDocuments(filter),
    ]);

    return {
      success: true,
      message: 'Payments retrieved successfully',
      data: payments,
      pagination: buildPagination(total, page, limit),
    };
  }

  /**
   * Returns a single payment by ID.
   */
  async getPaymentById(id: string): Promise<IPaymentDocument> {
    const payment = await Payment.findById(id)
      .populate('booking')
      .populate('customer', 'firstName lastName email phone');
    if (!payment) throw notFound('Payment');
    return payment;
  }
}

export default new PaymentService();
