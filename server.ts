import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  addCustomerAddress,
  calculateCartQuote,
  checkDeliveryArea,
  claimFirstRunAdmin,
  createCategoryAdmin,
  createProductAdmin,
  deleteBannerAdmin,
  deleteCategoryAdmin,
  deleteCouponAdmin,
  deleteCustomerAddress,
  deleteDeliveryAreaAdmin,
  deleteProductAdmin,
  deleteReviewAdmin,
  getAdminAuthStatus,
  getAdminOverview,
  getAdminReviews,
  getAllAdminOrders,
  getAllAdminProducts,
  getBannersAdmin,
  getCouponsAdmin,
  getCustomerById,
  getDeliveryAreasAdmin,
  getOrdersForCustomer,
  getPublicStorefront,
  getRestocksAdmin,
  loginAdmin,
  loginCustomer,
  placeOrder,
  recordRestockAdmin,
  registerCustomer,
  submitReview,
  trackOrderByIdAndMobile,
  updateCategoryAdmin,
  updateCustomerProfile,
  updateOrderAdmin,
  updateProductAdmin,
  updateSettingsAdmin,
  upsertBannerAdmin,
  upsertCouponAdmin,
  upsertDeliveryAreaAdmin,
  verifySessionToken,
  type SessionPayload,
} from './src/server/store.ts';

dotenv.config();

interface AuthRequest extends Request {
  session?: SessionPayload;
}

function extractBearer(req: Request): SessionPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  return verifySessionToken(token);
}

function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  req.session = extractBearer(req) ?? undefined;
  next();
}

function requireCustomer(req: AuthRequest, res: Response, next: NextFunction): void {
  const session = extractBearer(req);
  if (!session || session.role !== 'customer') {
    res.status(401).json({ error: 'Please sign in to your customer account.' });
    return;
  }
  req.session = session;
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  const session = extractBearer(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  req.session = session;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers (no X-Frame-Options to preserve AI Studio iframe embedding)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- Public Storefront ---
  app.get('/api/storefront', (_req, res) => {
    res.json(getPublicStorefront());
  });

  app.get('/api/delivery/check', (req, res) => {
    const pin = String(req.query.pin ?? '');
    const village = String(req.query.village ?? '');
    res.json(checkDeliveryArea(pin, village));
  });

  app.post('/api/cart/quote', (req, res) => {
    try {
      const { items, couponCode, pinCode, village } = req.body ?? {};
      const quote = calculateCartQuote(
        Array.isArray(items) ? items : [],
        typeof couponCode === 'string' ? couponCode : undefined,
        typeof pinCode === 'string' ? pinCode : undefined,
        typeof village === 'string' ? village : undefined,
      );
      res.json(quote);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate quote.' });
    }
  });

  // --- Orders & Tracking ---
  app.post('/api/orders', optionalAuth, (req: AuthRequest, res) => {
    try {
      const customerId = req.session?.role === 'customer' ? req.session.sub : undefined;
      const order = placeOrder(req.body ?? {}, customerId);
      res.status(201).json({ order });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not place order.' });
    }
  });

  app.post('/api/orders/track', (req, res) => {
    const orderId = String(req.body?.orderId ?? '');
    const mobile = String(req.body?.mobile ?? '');
    if (!orderId.trim() || !mobile.trim()) {
      res.status(400).json({ error: 'Order ID and mobile number are required.' });
      return;
    }
    const order = trackOrderByIdAndMobile(orderId, mobile);
    if (!order) {
      res.status(404).json({ error: 'No matching order found for that Order ID and mobile number.' });
      return;
    }
    res.json({ order });
  });

  // --- Reviews ---
  app.post('/api/reviews', optionalAuth, (req: AuthRequest, res) => {
    try {
      const customerId = req.session?.role === 'customer' ? req.session.sub : undefined;
      const review = submitReview(req.body ?? {}, customerId);
      res.status(201).json({ review });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to submit review.' });
    }
  });

  // --- Customer Auth & Account ---
  app.post('/api/auth/register', (req, res) => {
    try {
      const result = registerCustomer({
        fullName: String(req.body?.fullName ?? ''),
        email: String(req.body?.email ?? ''),
        mobile: String(req.body?.mobile ?? ''),
        password: String(req.body?.password ?? ''),
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const result = loginCustomer(String(req.body?.email ?? ''), String(req.body?.password ?? ''));
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials.' });
    }
  });

  app.get('/api/auth/me', requireCustomer, (req: AuthRequest, res) => {
    const customer = getCustomerById(req.session!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ customer });
  });

  app.patch('/api/auth/profile', requireCustomer, (req: AuthRequest, res) => {
    try {
      const customer = updateCustomerProfile(req.session!.sub, req.body ?? {});
      res.json({ customer });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Profile update failed.' });
    }
  });

  app.post('/api/auth/addresses', requireCustomer, (req: AuthRequest, res) => {
    try {
      const customer = addCustomerAddress(req.session!.sub, {
        label: String(req.body?.label ?? 'Home'),
        fullName: String(req.body?.fullName ?? ''),
        mobile: String(req.body?.mobile ?? ''),
        addressLine: String(req.body?.addressLine ?? ''),
        village: String(req.body?.village ?? ''),
        landmark: String(req.body?.landmark ?? ''),
        pinCode: String(req.body?.pinCode ?? ''),
        isDefault: Boolean(req.body?.isDefault),
      });
      res.status(201).json({ customer });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not save address.' });
    }
  });

  app.delete('/api/auth/addresses/:id', requireCustomer, (req: AuthRequest, res) => {
    try {
      const customer = deleteCustomerAddress(req.session!.sub, req.params.id);
      res.json({ customer });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not remove address.' });
    }
  });

  app.get('/api/my-orders', requireCustomer, (req: AuthRequest, res) => {
    res.json({ orders: getOrdersForCustomer(req.session!.sub) });
  });

  // --- Admin Auth ---
  app.get('/api/admin/status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/admin/claim', (req, res) => {
    try {
      const result = claimFirstRunAdmin({
        name: String(req.body?.name ?? 'Shivam'),
        email: String(req.body?.email ?? ''),
        password: String(req.body?.password ?? ''),
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Setup failed.' });
    }
  });

  app.post('/api/admin/login', (req, res) => {
    try {
      const result = loginAdmin({
        email: typeof req.body?.email === 'string' ? req.body.email : undefined,
        password: String(req.body?.password ?? ''),
      });
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid login.' });
    }
  });

  // --- Admin Protected Routes ---
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json(getAdminOverview());
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    res.json({ orders: getAllAdminOrders() });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    try {
      const order = updateOrderAdmin(req.params.id, req.body ?? {});
      res.json({ order });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update order.' });
    }
  });

  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    res.json({ products: getAllAdminProducts() });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    try {
      const product = createProductAdmin(req.body ?? {});
      res.status(201).json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create product.' });
    }
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
    try {
      const product = updateProductAdmin(req.params.id, req.body ?? {});
      res.json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update product.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    try {
      deleteProductAdmin(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to delete product.' });
    }
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    try {
      const category = createCategoryAdmin(req.body ?? {});
      res.status(201).json({ category });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create category.' });
    }
  });

  app.patch('/api/admin/categories/:id', requireAdmin, (req, res) => {
    try {
      const category = updateCategoryAdmin(req.params.id, req.body ?? {});
      res.json({ category });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update category.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    try {
      deleteCategoryAdmin(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to delete category.' });
    }
  });

  app.get('/api/admin/restocks', requireAdmin, (_req, res) => {
    res.json({ restocks: getRestocksAdmin() });
  });

  app.post('/api/admin/restocks', requireAdmin, (req, res) => {
    try {
      const result = recordRestockAdmin(req.body ?? {});
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to log restock.' });
    }
  });

  app.get('/api/admin/delivery-areas', requireAdmin, (_req, res) => {
    res.json({ areas: getDeliveryAreasAdmin() });
  });

  app.post('/api/admin/delivery-areas', requireAdmin, (req, res) => {
    try {
      const area = upsertDeliveryAreaAdmin(req.body ?? {});
      res.json({ area });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save area.' });
    }
  });

  app.delete('/api/admin/delivery-areas/:id', requireAdmin, (req, res) => {
    deleteDeliveryAreaAdmin(req.params.id);
    res.json({ ok: true });
  });

  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    res.json({ coupons: getCouponsAdmin() });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    try {
      const coupon = upsertCouponAdmin(req.body ?? {});
      res.json({ coupon });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save coupon.' });
    }
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    deleteCouponAdmin(req.params.id);
    res.json({ ok: true });
  });

  app.get('/api/admin/banners', requireAdmin, (_req, res) => {
    res.json({ banners: getBannersAdmin() });
  });

  app.post('/api/admin/banners', requireAdmin, (req, res) => {
    try {
      const banner = upsertBannerAdmin(req.body ?? {});
      res.json({ banner });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save banner.' });
    }
  });

  app.delete('/api/admin/banners/:id', requireAdmin, (req, res) => {
    deleteBannerAdmin(req.params.id);
    res.json({ ok: true });
  });

  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    try {
      const settings = updateSettingsAdmin(req.body ?? {});
      res.json({ settings });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save settings.' });
    }
  });

  app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
    res.json({ reviews: getAdminReviews() });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    deleteReviewAdmin(req.params.id);
    res.json({ ok: true });
  });

  // Unknown API routes return clean JSON 404
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // --- Frontend Serving ---
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SHIVA SHOP server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
