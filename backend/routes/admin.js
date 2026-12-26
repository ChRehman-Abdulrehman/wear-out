const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { adminLoginLimiter } = require('../middleware/rateLimiter');
const { handleValidation } = require('../middleware/validate');
const { body } = require('express-validator');

const codeRule = () => body('code').isString().trim().matches(/^\d{6}$/);

router.post(
  '/login',
  adminLoginLimiter,
  [body('email').isEmail(), body('password').isString().notEmpty()],
  handleValidation,
  ctrl.login
);

router.post(
  '/login/2fa',
  adminLoginLimiter,
  [body('tempToken').isString().notEmpty(), codeRule()],
  handleValidation,
  ctrl.loginVerify2FA
);

router.post('/logout', ctrl.logout);
router.get('/config', ctrl.getPublicConfig);
router.get('/me', protect, ctrl.me);

router.get('/2fa/status', protect, ctrl.get2FAStatus);
router.post('/2fa/setup', protect, ctrl.setup2FA);
router.post('/2fa/enable', protect, [codeRule()], handleValidation, ctrl.enable2FA);
router.post(
  '/2fa/disable',
  protect,
  [body('password').isString().notEmpty(), codeRule()],
  handleValidation,
  ctrl.disable2FA
);

module.exports = router;
