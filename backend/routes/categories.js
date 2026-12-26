const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');

// Public storefront taxonomy
router.get('/', ctrl.getPublicCategories);

// Admin management
router.get('/admin/all', protect, ctrl.adminList);
router.put('/reorder', protect, ctrl.reorderCategories);
router.post('/', protect, ctrl.createCategory);
router.put('/:id', protect, ctrl.updateCategory);
router.delete('/:id', protect, ctrl.removeCategory);

module.exports = router;
