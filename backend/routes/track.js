const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/trackController');
const { publicFormLimiter } = require('../middleware/rateLimiter');

router.post('/track', publicFormLimiter, ctrl.track);

module.exports = router;
