import { Router } from 'express';
import Settings from '../models/Settings.model';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { sendSuccess } from '../utils/apiResponse';
import { USER_ROLES } from '../constants';

const router = Router();
router.use(authenticate);

// GET /settings — get current settings (all roles)
router.get('/', async (_req, res, next) => {
  try {
    // Singleton pattern — always return the first document, create if none exists
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});
    sendSuccess(res, 200, 'Settings retrieved', { settings });
  } catch (e) { next(e); }
});

// PATCH /settings — update settings (super_admin and manager only)
router.patch(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  async (req, res, next) => {
    try {
      let settings = await Settings.findOne();
      if (!settings) settings = await Settings.create({});

      const {
        depositPercentage, premiumDeliveryFee,
        companyName, companyPhone, companyEmail, companyAddress,
        notifications,
      } = req.body as Partial<typeof settings>;

      if (depositPercentage !== undefined) settings.depositPercentage = depositPercentage;
      if (premiumDeliveryFee !== undefined) settings.premiumDeliveryFee = premiumDeliveryFee;
      if (companyName !== undefined) settings.companyName = companyName;
      if (companyPhone !== undefined) settings.companyPhone = companyPhone;
      if (companyEmail !== undefined) settings.companyEmail = companyEmail;
      if (companyAddress !== undefined) settings.companyAddress = companyAddress;
      if (notifications !== undefined) settings.notifications = { ...settings.notifications, ...notifications };

      await settings.save();
      sendSuccess(res, 200, 'Settings updated', { settings });
    } catch (e) { next(e); }
  },
);

export default router;
