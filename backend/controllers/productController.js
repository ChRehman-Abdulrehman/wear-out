const Product = require('../models/Product');
const { getOrSet } = require('../services/cache.service');
const {
  prepareProductChanges,
  invalidateProductCaches,
  sendProductError,
} = require('../services/productService');

exports.getProducts = async (req, res) => {
  try {
    const { category, subcategory, subSubcategory, featured, search, gender, page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const searchKey = search ? String(search).trim().toLowerCase().slice(0, 80) : '';
    const cacheKey = `products:list:${category || 'all'}:${subcategory || 'all'}:${subSubcategory || 'all'}:${gender || 'all'}:${pageNum}:${limitNum}:${searchKey}`;

    const fetchProducts = async () => {
      const filter = {};
      if (category) filter.category = category;
      if (subcategory) filter.subcategory = subcategory;
      if (subSubcategory) filter.subSubcategory = subSubcategory;
      if (featured === 'true') filter.featured = true;
      if (gender) filter.gender = gender;
      if (search) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(escaped, 'i');
        filter.$or = [
          { name: re },
          { description: re },
          { category: re },
          { subcategory: re },
          { subSubcategory: re },
        ];
      }
      const skip = (pageNum - 1) * limitNum;
      const [products, total] = await Promise.all([
        Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).select('-shopkeeper -featuredPending'),
        Product.countDocuments(filter),
      ]);
      return { products, total, page: pageNum, pages: Math.ceil(total / limitNum) };
    };

    const result = await getOrSet(cacheKey, 60, fetchProducts);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getProduct = async (req, res) => {
  try {
    const cacheKey = `product:v2:${req.params.id}`;

    const fetchProduct = async () => {
      const product = await Product.findById(req.params.id).select('-shopkeeper -featuredPending');
      if (!product) return res.status(404).json({ message: 'Product not found' });
      return product;
    };

    const result = await getOrSet(cacheKey, 300, fetchProduct);
    if (typeof result === 'string') {
      return res.json(JSON.parse(result));
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const fields = await prepareProductChanges({
      body: req.body,
      files: req.files || [],
      mode: 'admin',
    });
    const product = new Product(fields);
    await product.save();
    await invalidateProductCaches(product._id);
    res.status(201).json(product);
  } catch (err) {
    return sendProductError(res, err);
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const fields = await prepareProductChanges({
      body: req.body,
      files: req.files || [],
      product,
      mode: 'admin',
    });
    Object.assign(product, fields);
    await product.save();
    await invalidateProductCaches(product._id);
    res.json(product);
  } catch (err) {
    return sendProductError(res, err);
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const productId = req.params.id;
    const product = await Product.findByIdAndDelete(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    await invalidateProductCaches(productId);
    res.json({ message: 'Product removed', id: productId });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getFeaturedProducts = async (req, res) => {
  try {
    const cacheKey = 'products:featured:v2';

    const fetchFeatured = async () => {
      const products = await Product.find({ featured: true }).sort({ createdAt: -1 }).limit(20).select('-shopkeeper -featuredPending');
      return products;
    };

    const result = await getOrSet(cacheKey, 120, fetchFeatured);
    if (typeof result === 'string') {
      return res.json(JSON.parse(result));
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};
