const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/productController');
const { protect } = require('../middleware/auth');
const { productUpload } = require('../services/productService');
const { handleValidation } = require('../middleware/validate');
const { body } = require('express-validator');

router.get('/', ctrl.getProducts);
router.get('/featured', ctrl.getFeaturedProducts);
router.get('/:id', ctrl.getProduct);

router.post(
  '/',
  protect,
  productUpload,
  [
    body('name').isString().trim().notEmpty(),
    body('price').isFloat({ min: 0 }),
    body('category').isString().trim().notEmpty(),
    body('subcategory').optional({ nullable: true }).isString().trim(),
    body('subSubcategory').optional({ nullable: true }).isString().trim(),
    body('gender').optional().isIn(['Male', 'Female', 'Unisex']),
    body('rating').optional().isFloat({ min: 0, max: 5 }),
  ],
  handleValidation,
  ctrl.createProduct
);

router.put('/:id', protect, productUpload, ctrl.updateProduct);

router.delete('/:id', protect, ctrl.deleteProduct);

module.exports = router;
