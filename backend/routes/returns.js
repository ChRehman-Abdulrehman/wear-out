const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/returnController');
const { protect } = require('../middleware/auth');
const { publicFormLimiter } = require('../middleware/rateLimiter');

router.post('/', publicFormLimiter, ctrl.create);
router.get('/admin', protect, ctrl.list);
router.put('/admin/:id', protect, ctrl.update);

module.exports = router;
