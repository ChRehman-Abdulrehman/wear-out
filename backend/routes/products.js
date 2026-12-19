const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/productController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { handleValidation } = require('../middleware/validate');
const { body } = require('express-validator');

router.get('/', ctrl.getProducts);
router.get('/featured', ctrl.getFeaturedProducts);
router.get('/:id', ctrl.getProduct);

router.post(
  '/',
  protect,
  upload.array('images', 10),
  [
    body('name').isString().trim().notEmpty(),
    body('price').isFloat({ min: 0 }),
    body('category').isIn(['Shirts', 'Trousers', 'Caps', 'Watches', 'Accessories', 'Shoes', 'Un Stitch', 'Herbals']),
    body('gender').optional().isIn(['Male', 'Female', 'Unisex']),
    body('rating').optional().isFloat({ min: 0, max: 5 }),
  ],
  handleValidation,
  ctrl.createProduct
);

router.put('/:id', protect, upload.array('images', 10), ctrl.updateProduct);

router.delete('/:id', protect, ctrl.deleteProduct);

module.exports = router;
