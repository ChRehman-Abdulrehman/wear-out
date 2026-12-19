const Blog = require('../models/Blog');
const { uploadToCloudinary } = require('../middleware/upload');
const { importGoogleDoc, ImportError } = require('../services/googleDocsImport');
const { cleanBlogContent } = require('../utils/blogHtml');

// Public: get all published posts
exports.getBlogs = async (req, res) => {
  try {
    const { category, tag, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const filter = { published: true };
    if (category) filter.category = category;
    if (tag) filter.tags = tag;
    const skip = (pageNum - 1) * limitNum;
    const [blogs, total] = await Promise.all([
      Blog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).select('-content'),
      Blog.countDocuments(filter),
    ]);
    res.json({ blogs, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Public: get single post by slug
exports.getBlogBySlug = async (req, res) => {
  try {
    const blog = await Blog.findOne({ slug: req.params.slug, published: true });
    if (!blog) return res.status(404).json({ message: 'Blog post not found' });
    blog.views += 1;
    await blog.save();
    res.json(blog);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Public: get categories
exports.getCategories = async (req, res) => {
  try {
    const cats = await Blog.distinct('category', { published: true });
    res.json(cats);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: get all posts (including drafts)
exports.adminGetBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find().sort({ createdAt: -1 });
    res.json(blogs);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: create post
exports.createBlog = async (req, res) => {
  try {
    const { title, slug, excerpt, metaDescription, content, image, category, tags, published } = req.body;
    let finalSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const exists = await Blog.findOne({ slug: finalSlug });
    if (exists) return res.status(400).json({ message: 'Slug already exists' });
    const blog = new Blog({
      title,
      slug: finalSlug,
      excerpt,
      metaDescription: metaDescription || '',
      content: cleanBlogContent(content),
      image: image || '',
      category: category || 'General',
      tags: tags ? (typeof tags === 'string' ? tags.split(',').map((t) => t.trim()).filter(Boolean) : tags) : [],
      published: published === true || published === 'true',
    });
    await blog.save();
    res.status(201).json(blog);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: update post
exports.updateBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ message: 'Blog post not found' });
    const { title, slug, excerpt, metaDescription, content, image, category, tags, published } = req.body;
    if (title !== undefined) blog.title = title;
    if (slug !== undefined) blog.slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (excerpt !== undefined) blog.excerpt = excerpt;
    if (metaDescription !== undefined) blog.metaDescription = metaDescription;
    if (content !== undefined) blog.content = cleanBlogContent(content);
    if (image !== undefined) blog.image = image;
    if (category !== undefined) blog.category = category;
    if (tags !== undefined) blog.tags = typeof tags === 'string' ? tags.split(',').map((t) => t.trim()).filter(Boolean) : tags;
    if (published !== undefined) blog.published = published === true || published === 'true';
    await blog.save();
    res.json(blog);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: import a public Google Doc as an unpublished draft
exports.importBlogFromGoogleDocs = async (req, res) => {
  try {
    const { draft, imageCount } = await importGoogleDoc(req.body && req.body.url, {
      uploadImage: uploadToCloudinary,
    });
    let slug = draft.slug;
    let suffix = 2;
    while (await Blog.exists({ slug })) {
      slug = `${draft.slug}-${suffix}`;
      suffix += 1;
      if (suffix > 100) {
        slug = `${draft.slug}-${Date.now().toString(36)}`;
        break;
      }
    }
    res.json({ draft: { ...draft, slug }, imageCount });
  } catch (err) {
    if (err instanceof ImportError) {
      return res.status(err.status).json({ message: err.message });
    }
    console.error('Google Docs import failed:', err.message);
    return res.status(500).json({ message: 'Google Docs import failed. Please try again.' });
  }
};

// Admin: delete post
exports.deleteBlog = async (req, res) => {
  try {
    const blog = await Blog.findByIdAndDelete(req.params.id);
    if (!blog) return res.status(404).json({ message: 'Blog post not found' });
    res.json({ message: 'Blog post deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};
