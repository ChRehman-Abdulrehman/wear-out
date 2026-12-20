const express = require('express');
const router = express.Router();
const { shopkeeperProtect } = require('../middleware/shopkeeperAuth');
const Product = require('../models/Product');
const Order = require('../models/Order');
const {
  prepareProductChanges,
  invalidateProductCaches,
  productUpload,
  sendProductError,
} = require('../services/productService');

// All routes require shopkeeper auth
router.use(shopkeeperProtect);

// Products - shopkeeper's own only
router.get('/products', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find({ shopkeeper: req.shopkeeper._id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Product.countDocuments({ shopkeeper: req.shopkeeper._id }),
    ]);
    res.json({ products, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/products', productUpload, async (req, res) => {
  try {
    const fields = await prepareProductChanges({
      body: req.body,
      files: req.files || [],
      mode: 'seller',
    });
    const product = new Product({
      ...fields,
      featured: false,
      rating: 0,
      shopkeeper: req.shopkeeper._id,
      shopName: req.shopkeeper.shopName,
    });
    await product.save();
    await invalidateProductCaches(product._id);
    res.status(201).json(product);
  } catch (err) {
    return sendProductError(res, err);
  }
});

router.put('/products/:id', productUpload, async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, shopkeeper: req.shopkeeper._id });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const fields = await prepareProductChanges({
      body: req.body,
      files: req.files || [],
      product,
      mode: 'seller',
    });
    Object.assign(product, fields);
    await product.save();
    await invalidateProductCaches(product._id);
    res.json(product);
  } catch (err) {
    return sendProductError(res, err);
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, shopkeeper: req.shopkeeper._id });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    await invalidateProductCaches(product._id);
    res.json({ message: 'Product removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Orders - only orders containing this shopkeeper's products
router.get('/orders', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const myProducts = await Product.find({ shopkeeper: req.shopkeeper._id }).select('_id');
    const myProductIds = myProducts.map((p) => p._id);
    const filter = { 'items.product': { $in: myProductIds } };
    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Order.countDocuments(filter),
    ]);
    // Only return items belonging to this seller + customer contact (minimal PII)
    const safeOrders = orders.map((o) => {
      const obj = o.toObject();
      obj.items = obj.items.filter((it) => myProductIds.some((id) => id.toString() === it.product.toString()));
      return obj;
    });
    res.json({ orders: safeOrders, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/orders/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['Order Placed', 'Processing', 'On Delivery', 'Completed', 'Returned', 'Cancelled'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    // Ownership check: order must contain at least one of this seller's products
    const myProducts = await Product.find({ shopkeeper: req.shopkeeper._id }).select('_id');
    const myProductIds = myProducts.map((p) => p._id.toString());
    const hasOwnProduct = order.items.some((it) => myProductIds.includes(it.product.toString()));
    if (!hasOwnProduct) {
      return res.status(403).json({ message: 'Not authorized to update this order' });
    }
    order.status = status;
    if (status === 'Completed' && !order.deliveredAt) order.deliveredAt = new Date();
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Analytics - scoped to shopkeeper's own data
router.get('/analytics', async (req, res) => {
  try {
    const myProducts = await Product.find({ shopkeeper: req.shopkeeper._id }).select('_id');
    const myProductIds = myProducts.map((p) => p._id);
    const orders = await Order.find({ 'items.product': { $in: myProductIds } });

    const totalOrders = orders.length;
    const revenue = orders.filter((o) => o.status === 'Completed').reduce((s, o) => s + (o.total || 0), 0);
    const statusBreakdown = { Completed: 0, 'On Delivery': 0, Returned: 0, Cancelled: 0 };
    orders.forEach((o) => { if (statusBreakdown[o.status] !== undefined) statusBreakdown[o.status]++; });

    res.json({ totalOrders, revenue, statusBreakdown, totalProducts: myProducts.length });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Featured request - shopkeeper requests featured status for their product
router.put('/products/:id/request-featured', async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, shopkeeper: req.shopkeeper._id });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    product.featuredPending = true;
    await product.save();
    res.json({ message: 'Featured request sent to admin' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Customers - from shopkeeper's own orders
router.get('/customers', async (req, res) => {
  try {
    const myProducts = await Product.find({ shopkeeper: req.shopkeeper._id }).select('_id');
    const myProductIds = myProducts.map((p) => p._id);
    const orders = await Order.find({ 'items.product': { $in: myProductIds } });

    const customerMap = new Map();
    orders.forEach((o) => {
      if (o.customer && o.customer.whatsapp) {
        customerMap.set(o.customer.whatsapp, o.customer);
      }
    });
    res.json(Array.from(customerMap.values()));
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
