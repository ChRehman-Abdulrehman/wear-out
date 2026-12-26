const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/newsletterController');
const { protect } = require('../middleware/auth');
const { publicFormLimiter } = require('../middleware/rateLimiter');

router.post('/', publicFormLimiter, ctrl.subscribe);
router.get('/admin', protect, ctrl.list);

module.exports = router;
