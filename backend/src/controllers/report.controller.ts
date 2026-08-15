// ============================================================
// Report Controller
// ============================================================

import { Request, Response, NextFunction } from 'express';
import reportService from '../services/report.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';

type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export class ReportController {
  /**
   * GET /reports/:period   — period: daily | weekly | monthly | yearly
   */
  async generate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const period = req.params.period as ReportPeriod;
      const validPeriods: ReportPeriod[] = ['daily', 'weekly', 'monthly', 'yearly'];

      if (!validPeriods.includes(period)) {
        res.status(400).json({
          success: false,
          message: `Invalid period. Must be one of: ${validPeriods.join(', ')}`,
        });
        return;
      }

      const referenceDate = req.query.date ? new Date(req.query.date as string) : undefined;
      const report = await reportService.generateReport(period, referenceDate);

      await createAuditLog({
        action: AUDIT_ACTIONS.REPORT_GENERATED,
        req,
        details: { period, label: report.label },
      });

      sendSuccess(res, 200, `${period.charAt(0).toUpperCase() + period.slice(1)} report generated`, {
        report,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /reports/:period/revenue-by-method
   */
  async revenueByMethod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const period = req.params.period as ReportPeriod;
      const referenceDate = req.query.date ? new Date(req.query.date as string) : undefined;
      const data = await reportService.getRevenueByMethod(period, referenceDate);
      sendSuccess(res, 200, 'Revenue breakdown retrieved', { data });
    } catch (err) {
      next(err);
    }
  }
}

export default new ReportController();
