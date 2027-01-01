import axios from 'axios';
import { ADMIN_LOGIN_PATH, SELLER_LOGIN_PATH } from './authPaths';
import { compressImageFile } from './lib/imageCompression';

const base = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');
const BASE = base ? `${base}/api` : '/api';
const client = axios.create({ baseURL: BASE, withCredentials: true, timeout: 20000 });
const sellerClient = axios.create({ baseURL: BASE, withCredentials: true, timeout: 20000 });

// Remove legacy localStorage tokens from older builds; sessions now live in
// httpOnly cookies and are never readable by page JavaScript.
['wearout_admin_token', 'wearout_admin_email', 'wearout_seller_token', 'wearout_seller'].forEach((key) => {
  try { localStorage.removeItem(key); } catch { /* storage unavailable */ }
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && window.location.pathname.startsWith('/admin')) {
      window.location.replace(ADMIN_LOGIN_PATH);
    }
    return Promise.reject(err);
  }
);

sellerClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && window.location.pathname.startsWith('/seller')) {
      window.location.replace(SELLER_LOGIN_PATH);
    }
    return Promise.reject(err);
  }
);

export const api = {
  // public config
  getConfig: () => client.get('/admin/config').then((r) => r.data),
  getPublicSettings: () => client.get('/settings').then((r) => r.data),

  // categories
  getCategories: () => client.get('/categories').then((r) => r.data),
  adminGetCategories: () => client.get('/categories/admin/all').then((r) => r.data),
  adminCreateCategory: (data) => client.post('/categories', data).then((r) => r.data),
  adminUpdateCategory: (id, data) => client.put(`/categories/${id}`, data).then((r) => r.data),
  adminDeleteCategory: (id) => client.delete(`/categories/${id}`).then((r) => r.data),
  adminReorderCategories: (ids) => client.put('/categories/reorder', { ids }).then((r) => r.data),

  // products
  getProducts: (params = {}) => client.get('/products', { params }).then((r) => r.data),
  getProduct: (id) => client.get(`/products/${id}`).then((r) => r.data),

  // orders
  createOrder: (payload, idempotencyKey) => client.post(
    '/orders',
    payload,
    idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
  ).then((r) => r.data),
  getHealthMetrics: () => client.get('/health/metrics').then((r) => r.data),
  getOrder: (id) => client.get(`/orders/${id}`).then((r) => r.data),

  // coupons
  validateCoupon: (code, subtotal) => client.post('/coupons/validate', { code, subtotal }).then((r) => r.data),
  getCoupons: () => client.get('/coupons').then((r) => r.data),
  createCoupon: (data) => client.post('/coupons', data).then((r) => r.data),
  updateCoupon: (id, data) => client.put(`/coupons/${id}`, data).then((r) => r.data),
  deleteCoupon: (id) => client.delete(`/coupons/${id}`).then((r) => r.data),

  // order tracking (public)
  trackOrder: (payload) => client.post('/orders/track', payload).then((r) => r.data),

  // notify me (public) + admin
  notifyRequest: (payload) => client.post('/notify', payload).then((r) => r.data),
  adminGetNotify: () => client.get('/notify/admin').then((r) => r.data),

  // returns/exchanges (public) + admin
  createReturn: (payload) => client.post('/returns', payload).then((r) => r.data),
  adminGetReturns: () => client.get('/returns/admin').then((r) => r.data),
  adminUpdateReturn: (id, data) => client.put(`/returns/admin/${id}`, data).then((r) => r.data),

  // newsletter
  newsletterSubscribe: (email) => client.post('/newsletter', { email }).then((r) => r.data),
  adminGetNewsletter: () => client.get('/newsletter/admin').then((r) => r.data),

  // store settings
  getSettings: () => client.get('/settings').then((r) => r.data),
  adminGetSettings: () => client.get('/settings/admin').then((r) => r.data),
  adminSaveSettings: (data) => client.put('/settings/admin', data).then((r) => r.data),
  adminUploadSiteImage: async (file) => {
    const optimized = await compressImageFile(file);
    const fd = new FormData();
    fd.append('image', optimized);
    return client.post('/settings/admin/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  adminUploadSiteVideo: async (file, onProgress) => {
    const fd = new FormData();
    fd.append('video', file);
    return client.post('/settings/admin/upload-media', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
      },
    }).then((r) => r.data);
  },

  // reviews
  submitReview: (payload) => client.post('/reviews', payload).then((r) => r.data),
  getApprovedReviews: (productId) => client.get(`/reviews/product/${productId}`).then((r) => r.data),
  getProductRating: (productId) => client.get(`/reviews/product/${productId}/rating`).then((r) => r.data),

  // admin auth
  login: (email, password) => client.post('/admin/login', { email, password }).then((r) => r.data),
  verifyAdmin2FA: (tempToken, code) => client.post('/admin/login/2fa', { tempToken, code }).then((r) => r.data),
  adminLogout: () => client.post('/admin/logout').then((r) => r.data),
  me: () => client.get('/admin/me').then((r) => r.data),
  admin2FAStatus: () => client.get('/admin/2fa/status').then((r) => r.data),
  admin2FASetup: () => client.post('/admin/2fa/setup').then((r) => r.data),
  admin2FAEnable: (code) => client.post('/admin/2fa/enable', { code }).then((r) => r.data),
  admin2FADisable: (password, code) => client.post('/admin/2fa/disable', { password, code }).then((r) => r.data),

  // admin products
  createProduct: (formData) =>
    client.post('/products', formData).then((r) => r.data),
  updateProduct: (id, formData) =>
    client.put(`/products/${id}`, formData).then((r) => r.data),
  deleteProduct: (id) => client.delete(`/products/${id}`).then((r) => r.data),

  // admin orders
  getOrders: (params = {}) => client.get('/orders', { params }).then((r) => r.data),
  updateOrderStatus: (id, status, courier) =>
    client.put(`/orders/${id}/status`, { status, courier }).then((r) => r.data),

  // admin reviews
  getPendingReviews: () => client.get('/reviews/pending').then((r) => r.data),
  setReviewStatus: (id, status) => client.put(`/reviews/${id}/status`, { status }).then((r) => r.data),
  deleteReview: (id) => client.delete(`/reviews/${id}`).then((r) => r.data),

  // analytics
  getDashboard: (month, year) => client.get('/analytics/dashboard', { params: { month, year } }).then((r) => r.data),
  getCustomers: () => client.get('/analytics/customers').then((r) => r.data),
  getLogistics: (month, year) => client.get('/analytics/logistics', { params: { month, year } }).then((r) => r.data),

  // courier
  getCouriers: () => client.get('/courier/couriers').then((r) => r.data),
  toggleCourier: (id) => client.post(`/courier/couriers/${id}/toggle`).then((r) => r.data),
  getOptimizer: () => client.get('/courier/optimizer').then((r) => r.data),

  // admin shopkeepers
  getShopkeepers: () => client.get('/admin/shopkeepers').then((r) => r.data),
  getPendingShopkeepers: () => client.get('/admin/shopkeepers/pending').then((r) => r.data),
  updateShopkeeperStatus: (id, status) => client.put(`/admin/shopkeepers/${id}/status`, { status }).then((r) => r.data),

  // admin featured requests
  getFeaturedRequests: () => client.get('/admin/featured-requests').then((r) => r.data),
  approveFeatured: (id) => client.put(`/admin/featured-requests/${id}/approve`).then((r) => r.data),
  rejectFeatured: (id) => client.put(`/admin/featured-requests/${id}/reject`).then((r) => r.data),

  // seller auth
  sellerSignup: (data) => client.post('/seller/signup', data).then((r) => r.data),
  sellerLogin: (email, password) => client.post('/seller/login', { email, password }).then((r) => r.data),
  sellerLogout: () => sellerClient.post('/seller/logout').then((r) => r.data),
  sellerGetProfile: () => sellerClient.get('/seller/me').then((r) => r.data),

  // seller products
  sellerGetProducts: (params = {}) => sellerClient.get('/seller/products', { params }).then((r) => r.data),
  sellerCreateProduct: (formData) =>
    sellerClient.post('/seller/products', formData).then((r) => r.data),
  sellerUpdateProduct: (id, formData) =>
    sellerClient.put(`/seller/products/${id}`, formData).then((r) => r.data),
  sellerDeleteProduct: (id) => sellerClient.delete(`/seller/products/${id}`).then((r) => r.data),
  sellerRequestFeatured: (id) => sellerClient.put(`/seller/products/${id}/request-featured`, {}).then((r) => r.data),

  // seller orders
  sellerGetOrders: (params = {}) => sellerClient.get('/seller/orders', { params }).then((r) => r.data),
  sellerUpdateOrderStatus: (id, status) =>
    sellerClient.put(`/seller/orders/${id}/status`, { status }).then((r) => r.data),

  // seller analytics
  sellerGetDashboard: () => sellerClient.get('/seller/analytics').then((r) => r.data),
  sellerGetCustomers: () => sellerClient.get('/seller/customers').then((r) => r.data),

  // blog (public)
  getBlogs: (params = {}) => client.get('/blog', { params }).then((r) => r.data),
  getBlogBySlug: (slug) => client.get(`/blog/${slug}`).then((r) => r.data),
  getBlogCategories: () => client.get('/blog/categories').then((r) => r.data),

  // blog (admin)
  adminGetBlogs: () => client.get('/blog/admin/all').then((r) => r.data),
  adminCreateBlog: (data) => client.post('/blog/admin', data).then((r) => r.data),
  adminUpdateBlog: (id, data) => client.put(`/blog/admin/${id}`, data).then((r) => r.data),
  adminDeleteBlog: (id) => client.delete(`/blog/admin/${id}`).then((r) => r.data),
  adminUploadBlogImage: async (file) => {
    const optimized = await compressImageFile(file);
    const fd = new FormData();
    fd.append('image', optimized);
    return client.post('/blog/admin/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  adminImportGoogleDoc: (url) =>
    client.post('/blog/admin/import/google-docs', { url }, { timeout: 120000 }).then((r) => r.data),
};

export default api;
