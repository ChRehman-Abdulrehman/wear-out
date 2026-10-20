const express = require('express');
const router = express.Router();
const { shopkeeperProtect } = require('../middleware/shopkeeperAuth');
const Product = require('../models/Product');
const Order = require('../models/Order');
const upload = require('../middleware/upload');
const { uploadToCloudinary } = require('../middleware/upload');

// Product photos: keep full portrait aspect, resize + compress at upload
const PRODUCT_UPLOAD = {
  folder: 'wearout/products',
  transformation: [{ width: 1400, height: 1866, crop: 'limit', quality: 'auto:good' }],
};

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

router.post('/products', upload.array('images', 10), async (req, res) => {
  try {
    const { name, description, price, sizes, category, gender, inStock, stock, featured } = req.body;
    let parsedSizes = sizes;
    if (typeof sizes === 'string') parsedSizes = sizes.split(',').map((s) => s.trim()).filter(Boolean);
    let imageUrl = '';
    let images = [];
    if (req.files && req.files.length > 0) {
      const uploads = await Promise.all(req.files.map((f) => uploadToCloudinary(f, PRODUCT_UPLOAD)));
      images = uploads.map((r) => r.secure_url);
      imageUrl = images[0] || '';
    } else if (req.file) {
      const result = await uploadToCloudinary(req.file, PRODUCT_UPLOAD);
      imageUrl = result.secure_url;
      images = [imageUrl];
    }
    const stockNum = stock !== undefined ? Number(stock) : 0;
    const product = new Product({
      name,
      description,
      price: Number(price),
      sizes: parsedSizes && parsedSizes.length ? parsedSizes : ['S', 'M', 'L', 'XL'],
      category,
      gender: gender || 'Unisex',
      image: imageUrl,
      images,
      inStock: stockNum > 0 ? true : (inStock === 'false' || inStock === false ? false : true),
      stock: stockNum,
      featured: false,
      shopkeeper: req.shopkeeper._id,
      shopName: req.shopkeeper.shopName,
    });
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/products/:id', upload.array('images', 10), async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, shopkeeper: req.shopkeeper._id });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const { name, description, price, sizes, category, gender, inStock, stock } = req.body;
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = Number(price);
    if (category !== undefined) product.category = category;
    if (gender !== undefined) product.gender = gender;
    if (stock !== undefined) {
      const s = Number(stock);
      product.stock = Number.isFinite(s) && s >= 0 ? s : 0;
      if (product.stock > 0) product.inStock = true;
    }
    if (sizes !== undefined) {
      let parsed = typeof sizes === 'string' ? sizes.split(',').map((s) => s.trim()).filter(Boolean) : sizes;
      if (parsed.length) product.sizes = parsed;
    }
    if (inStock !== undefined) product.inStock = inStock === 'false' || inStock === false ? false : true;
    if (req.files && req.files.length > 0) {
      const uploads = await Promise.all(req.files.map((f) => uploadToCloudinary(f, PRODUCT_UPLOAD)));
      const newImages = uploads.map((r) => r.secure_url);
      product.images = [...(product.images || []), ...newImages];
      if (!product.image && product.images.length) product.image = product.images[0];
    } else if (req.file) {
      const result = await uploadToCloudinary(req.file, PRODUCT_UPLOAD);
      product.image = result.secure_url;
      if (!product.images || product.images.length === 0) product.images = [result.secure_url];
    }
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, shopkeeper: req.shopkeeper._id });
    if (!product) return res.status(404).json({ message: 'Product not found' });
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
