import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import WipeRouter from './components/WipeRouter';
import ScrollToTop from './components/ScrollToTop';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Category from './pages/Category';
import Search from './pages/Search';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import About from './pages/About';
import Contact from './pages/Contact';
import BulkOrders from './pages/BulkOrders';
import FAQ from './pages/FAQ';
import Blog from './pages/Blog';
import BlogDetail from './pages/BlogDetail';
import NotFound from './pages/NotFound';
import Wishlist from './pages/Wishlist';
import Track from './pages/Track';
import Returns from './pages/Returns';
const HeroPage = lazy(() => import('./pages/Hero/HeroPage'));
import { CartProvider } from './context/CartContext';
import { AdminAuthProvider } from './context/AdminAuth';
import { ConfigProvider } from './context/ConfigContext';
import { CategoryProvider } from './context/CategoryContext';
import { ADMIN_LOGIN_PATH, SELLER_LOGIN_PATH, SELLER_SIGNUP_PATH } from './authPaths';
import store from './store';
import { Provider } from 'react-redux';

const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Products = lazy(() => import('./pages/admin/Products'));
const Orders = lazy(() => import('./pages/admin/Orders'));
const BlogManager = lazy(() => import('./pages/admin/BlogManager'));
const Coupons = lazy(() => import('./pages/admin/Coupons'));
const Customers = lazy(() => import('./pages/admin/Customers'));
const ReviewsModeration = lazy(() => import('./pages/admin/ReviewsModeration'));
const Shopkeepers = lazy(() => import('./pages/admin/Shopkeepers'));
const FeaturedRequests = lazy(() => import('./pages/admin/FeaturedRequests'));
const CourierHub = lazy(() => import('./pages/admin/CourierHub'));
const Logistics = lazy(() => import('./pages/admin/Logistics'));
const Analytics = lazy(() => import('./pages/admin/Analytics'));
const Requests = lazy(() => import('./pages/admin/Requests'));
const Categories = lazy(() => import('./pages/admin/Categories'));
const HomeImages = lazy(() => import('./pages/admin/HomeImages'));
const SiteBackgroundAdmin = lazy(() => import('./pages/admin/SiteBackground'));
const AnnouncementAdmin = lazy(() => import('./pages/admin/Announcement'));
const AdminSecurity = lazy(() => import('./pages/admin/AdminSecurity'));
const SellerLogin = lazy(() => import('./pages/seller/SellerLogin'));
const SellerSignup = lazy(() => import('./pages/seller/SellerSignup'));
const ShopkeeperLayout = lazy(() => import('./pages/seller/ShopkeeperLayout'));
const ShopkeeperDashboard = lazy(() => import('./pages/seller/ShopkeeperDashboard'));
const ShopkeeperProducts = lazy(() => import('./pages/seller/ShopkeeperProducts'));
const ShopkeeperOrders = lazy(() => import('./pages/seller/ShopkeeperOrders'));
const ShopkeeperCustomers = lazy(() => import('./pages/seller/ShopkeeperCustomers'));

function AdminFallback() {
  return <div className="min-h-[60vh] bg-mist" aria-hidden="true" />;
}

function Suspended({ children }) {
  return <Suspense fallback={<AdminFallback />}>{children}</Suspense>;
}

export default function App() {
  return (
    <WipeRouter>
      <ScrollToTop />
      <Provider store={store}>
        <ConfigProvider>
          <CategoryProvider>
          <AdminAuthProvider>
            <CartProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/home" element={<Home />} />
                  <Route path="/home-page" element={<Suspended><HeroPage /></Suspended>} />
                  <Route path="/hero" element={<Suspended><HeroPage /></Suspended>} />
                  <Route path="/shirts" element={<Category />} />
                  <Route path="/winter-wear" element={<Category />} />
                  <Route path="/hoodies" element={<Navigate to="/winter-wear/" replace />} />
                  <Route path="/trousers" element={<Category />} />
                  <Route path="/caps" element={<Category />} />
                  <Route path="/unstitch" element={<Category />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/watches" element={<Category />} />
                  <Route path="/accessories" element={<Category />} />
                  <Route path="/shoes" element={<Category />} />
                  <Route path="/herbals" element={<Category />} />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/track" element={<Track />} />
                  <Route path="/returns" element={<Returns />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/bulk-orders" element={<BulkOrders />} />
                  <Route path="/faq" element={<FAQ />} />
                  <Route path="/blog" element={<Blog />} />
                  <Route path="/blog/:slug" element={<BlogDetail />} />
                  <Route path="/:parentSlug/:subSlug/:subSubSlug" element={<Category />} />
                  <Route path="/:parentSlug/:subSlug" element={<Category />} />
                  <Route path="/:slug" element={<Category />} />
                </Route>

                <Route path={ADMIN_LOGIN_PATH} element={<Suspended><AdminLogin /></Suspended>} />
                <Route path={SELLER_LOGIN_PATH} element={<Suspended><SellerLogin /></Suspended>} />
                <Route path={SELLER_SIGNUP_PATH} element={<Suspended><SellerSignup /></Suspended>} />
                <Route path="/seller" element={<Suspended><ShopkeeperLayout /></Suspended>}>
                  <Route index element={<ShopkeeperDashboard />} />
                  <Route path="products" element={<ShopkeeperProducts />} />
                  <Route path="orders" element={<ShopkeeperOrders />} />
                  <Route path="customers" element={<ShopkeeperCustomers />} />
                </Route>
                <Route path="/admin" element={<ProtectedRoute />}>
                  <Route element={<Suspended><AdminLayout /></Suspended>}>
                    <Route index element={<Dashboard />} />
                    <Route path="products" element={<Products />} />
                    <Route path="categories" element={<Suspense fallback={<AdminFallback />}><Categories /></Suspense>} />
                    <Route path="home-images" element={<Suspense fallback={<AdminFallback />}><HomeImages /></Suspense>} />
                    <Route path="site-background" element={<Suspense fallback={<AdminFallback />}><SiteBackgroundAdmin /></Suspense>} />
                    <Route path="announcement" element={<Suspense fallback={<AdminFallback />}><AnnouncementAdmin /></Suspense>} />
                    <Route path="orders" element={<Orders />} />
                    <Route path="coupons" element={<Coupons />} />
                    <Route path="blog" element={<BlogManager />} />
                    <Route path="customers" element={<Suspense fallback={<AdminFallback />}><Customers /></Suspense>} />
                    <Route path="reviews" element={<Suspense fallback={<AdminFallback />}><ReviewsModeration /></Suspense>} />
                    <Route path="shopkeepers" element={<Suspense fallback={<AdminFallback />}><Shopkeepers /></Suspense>} />
                    <Route path="featured-requests" element={<Suspense fallback={<AdminFallback />}><FeaturedRequests /></Suspense>} />
                    <Route path="courier" element={<Suspense fallback={<AdminFallback />}><CourierHub /></Suspense>} />
                    <Route path="logistics" element={<Suspense fallback={<AdminFallback />}><Logistics /></Suspense>} />
                    <Route path="analytics" element={<Suspense fallback={<AdminFallback />}><Analytics /></Suspense>} />
                    <Route path="requests" element={<Suspense fallback={<AdminFallback />}><Requests /></Suspense>} />
                    <Route path="security" element={<Suspense fallback={<AdminFallback />}><AdminSecurity /></Suspense>} />
                  </Route>
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </CartProvider>
          </AdminAuthProvider>
          </CategoryProvider>
        </ConfigProvider>
      </Provider>
    </WipeRouter>
  );
}
