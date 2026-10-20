const Product = require('../models/Product');
const { uploadToCloudinary } = require('../middleware/upload');
const { getOrSet, invalidate } = require('../services/cache.service');

// Product photos: keep full portrait aspect, resize + compress at upload
const PRODUCT_UPLOAD = {
  folder: 'wearout/products',
  transformation: [{ width: 1400, height: 1866, crop: 'limit', quality: 'auto:good' }],
};

exports.getProducts = async (req, res) => {
  try {
    const { category, featured, search, gender, page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const cacheKey = `products:list:${category || 'all'}:${gender || 'all'}:${pageNum}:${limitNum}`;

    const fetchProducts = async () => {
      const filter = {};
      if (category) filter.category = category;
      if (featured === 'true') filter.featured = true;
      if (gender) filter.gender = gender;
      if (search) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(escaped, 'i');
        filter.$or = [{ name: re }, { description: re }, { category: re }];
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
    const cacheKey = `product:${req.params.id}`;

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
    const { name, description, price, sizes, category, inStock, stock, featured, rating, gender, salePrice, saleStart, saleEnd } = req.body;
    let parsedSizes = sizes;
    if (typeof sizes === 'string') {
      parsedSizes = sizes.split(',').map((s) => s.trim()).filter(Boolean);
    }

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
    const saleNum = salePrice !== undefined && salePrice !== '' ? Number(salePrice) : 0;

    const product = new Product({
      name,
      description,
      price: Number(price),
      salePrice: Number.isFinite(saleNum) && saleNum > 0 ? saleNum : 0,
      saleStart: saleStart ? new Date(saleStart) : null,
      saleEnd: saleEnd ? new Date(saleEnd) : null,
      sizes: parsedSizes && parsedSizes.length ? parsedSizes : ['S', 'M', 'L', 'XL'],
      category,
      image: imageUrl,
      images,
      inStock: stockNum > 0 ? true : (inStock === 'false' || inStock === false ? false : true),
      stock: stockNum,
      featured: featured === 'true' || featured === true,
      rating: rating !== undefined ? Number(rating) : 0,
      gender: gender || 'Unisex',
    });
    await product.save();

    // Invalidate relevant caches
    await invalidate(`products:list:*`);
    await invalidate(`products:featured`);
    await invalidate(`product:${product._id}`);

    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const { name, description, price, sizes, category, inStock, stock, featured, rating, gender, salePrice, saleStart, saleEnd } = req.body;
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = Number(price);
    if (salePrice !== undefined) {
      const s = salePrice === '' ? 0 : Number(salePrice);
      product.salePrice = Number.isFinite(s) && s > 0 ? s : 0;
    }
    if (saleStart !== undefined) product.saleStart = saleStart ? new Date(saleStart) : null;
    if (saleEnd !== undefined) product.saleEnd = saleEnd ? new Date(saleEnd) : null;
    if (category !== undefined) product.category = category;
    if (rating !== undefined) product.rating = Number(rating);
    if (gender !== undefined) product.gender = gender;
    if (stock !== undefined) {
      const s = Number(stock);
      product.stock = Number.isFinite(s) && s >= 0 ? s : 0;
      if (product.stock > 0) product.inStock = true;
    }
    if (sizes !== undefined) {
      let parsed = sizes;
      if (typeof sizes === 'string') parsed = sizes.split(',').map((s) => s.trim()).filter(Boolean);
      if (parsed.length) product.sizes = parsed;
    }
    if (inStock !== undefined) product.inStock = inStock === 'false' || inStock === false ? false : true;
    if (featured !== undefined) product.featured = featured === 'true' || featured === true;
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

    // Invalidate relevant caches
    await invalidate(`products:list:*`);
    await invalidate(`products:featured`);
    await invalidate(`product:${product._id}`);

    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const productId = req.params.id;
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Invalidate relevant caches
    await invalidate(`products:list:*`);
    await invalidate(`products:featured`);
    await invalidate(`product:${productId}`);

    res.json({ message: 'Product removed', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getFeaturedProducts = async (req, res) => {
  try {
    const cacheKey = 'products:featured';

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