import type {
  AdminActivity, AdminUser, AnnouncementBar, Banner, BannerPlacement, BrandContent, Cart, CartItem,
  Category, Coupon, Customer, DashboardStats, FAQ, FulfillmentStatus, HomepageSection,
  Order, PaginatedResponse, Paise, PaymentStatus, PolicyPage, Product, RefundStatus,
  RevenueDataPoint, Review, ReviewsResponse, ReviewStatus, SiteSettings, TopProduct, Address,
} from '../../types';
import type {
  CheckoutValidationResult, IAdminAuthService, IAdminBannerService, IAdminCategoryService,
  IAdminContentService, IAdminCouponService, IAdminCustomerService, IAdminOrderService,
  IAdminProductService, IAdminReviewService, IAdminSettingsService, IAuthService, IBannerService, ICartService,
  ICategoryService, IContentService, ICouponService, IDashboardService, IMediaService,
  IOrderService, IPaymentService, IRazorpayCreateOrderResponse,
  IRazorpayVerifyPayload, IReviewService, ISettingsService, IWishlistService, MediaUploadOptions,
  MediaUploadResult, OrderFilters, ProductFilters,
  ReviewFilters, ReviewSubmitData,
} from '../contracts';
import { apiRequest, initCsrfCookie } from './httpClient';

/**
 * Laravel REST API Implementations.
 * Used exclusively when VITE_DATA_MODE=api.
 * Never falls back silently to mock data.
 */

export class ApiProductService implements IAdminProductService {
  private readonly adminPrefix: boolean;
  constructor(adminPrefix = false) {
    this.adminPrefix = adminPrefix;
  }
  private base() {
    return this.adminPrefix ? '/admin/products' : '/products';
  }
  getAll(filters: ProductFilters = {}): Promise<PaginatedResponse<Product>> {
    return apiRequest(this.base(), { params: { ...filters } });
  }
  getBySlug(slug: string): Promise<Product | null> {
    return apiRequest(`/products/${slug}`);
  }
  getById(id: string): Promise<Product | null> {
    return apiRequest(`${this.base()}/${id}`);
  }
  getFeatured(): Promise<Product[]> {
    return apiRequest('/products', { params: { featured: true } }).then((r: unknown) =>
      Array.isArray(r) ? r : (r as PaginatedResponse<Product>).data,
    );
  }
  getBestSellers(): Promise<Product[]> {
    return apiRequest('/products', { params: { sort: 'popular' } }).then((r: unknown) =>
      Array.isArray(r) ? r : (r as PaginatedResponse<Product>).data,
    );
  }
  getNewArrivals(): Promise<Product[]> {
    return apiRequest('/products', { params: { sort: 'newest' } }).then((r: unknown) =>
      Array.isArray(r) ? r : (r as PaginatedResponse<Product>).data,
    );
  }
  getRelated(productId: string): Promise<Product[]> {
    return apiRequest(`/products/${productId}/related`);
  }
  search(query: string): Promise<Product[]> {
    return apiRequest('/products', { params: { search: query } }).then((r: unknown) =>
      Array.isArray(r) ? r : (r as PaginatedResponse<Product>).data,
    );
  }
  create(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    return apiRequest('/admin/products', { method: 'POST', body: data });
  }
  update(id: string, data: Partial<Product>): Promise<Product> {
    return apiRequest(`/admin/products/${id}`, { method: 'PATCH', body: data });
  }
  delete(id: string): Promise<void> {
    return apiRequest(`/admin/products/${id}`, { method: 'DELETE' });
  }
  updateStock(id: string, stock: number): Promise<Product> {
    return apiRequest(`/admin/products/${id}`, { method: 'PATCH', body: { stock } });
  }
  toggleVisibility(id: string): Promise<Product> {
    return apiRequest(`/admin/products/${id}/toggle-visibility`, { method: 'PATCH' });
  }
}

export class ApiCategoryService implements ICategoryService, IAdminCategoryService {
  getAll(): Promise<Category[]> {
    return apiRequest('/categories');
  }
  getAllAdmin(): Promise<Category[]> {
    return apiRequest('/admin/categories');
  }
  getBySlug(slug: string): Promise<Category | null> {
    return apiRequest(`/categories/${slug}`);
  }
  create(data: Omit<Category, 'id' | 'createdAt' | 'updatedAt' | 'productCount'>): Promise<Category> {
    return apiRequest('/admin/categories', { method: 'POST', body: data });
  }
  update(id: string, data: Partial<Category>): Promise<Category> {
    return apiRequest(`/admin/categories/${id}`, { method: 'PATCH', body: data });
  }
  delete(id: string): Promise<void> {
    return apiRequest(`/admin/categories/${id}`, { method: 'DELETE' });
  }
  reorder(ids: string[]): Promise<void> {
    return apiRequest('/admin/categories/reorder', { method: 'POST', body: { ids } });
  }
}

export class ApiCartService implements ICartService {
  getCart(): Promise<Cart> {
    return apiRequest('/cart');
  }
  addItem(productId: string, variantId?: string, quantity = 1): Promise<Cart> {
    return apiRequest('/cart/items', { method: 'POST', body: { productId, variantId, quantity } });
  }
  updateQuantity(itemId: string, quantity: number): Promise<Cart> {
    return apiRequest(`/cart/items/${itemId}`, { method: 'PATCH', body: { quantity } });
  }
  removeItem(itemId: string): Promise<Cart> {
    return apiRequest(`/cart/items/${itemId}`, { method: 'DELETE' });
  }
  applyCoupon(code: string): Promise<Cart> {
    return apiRequest('/cart/coupon', { method: 'POST', body: { code } });
  }
  removeCoupon(): Promise<Cart> {
    return apiRequest('/cart/coupon', { method: 'DELETE' });
  }
  clearCart(): Promise<Cart> {
    return apiRequest('/cart', { method: 'DELETE' });
  }
  revalidateCart(): Promise<Cart> {
    return apiRequest('/cart/revalidate', { method: 'POST' });
  }
}

export class ApiOrderService implements IOrderService, IAdminOrderService {
  getMyOrders(): Promise<Order[]> {
    return apiRequest('/orders');
  }
  getOrderById(id: string): Promise<Order | null> {
    return apiRequest(`/orders/${id}`);
  }
  validateCheckout(couponCode?: string): Promise<CheckoutValidationResult> {
    return apiRequest('/checkout/validate', { method: 'POST', body: { couponCode } });
  }
  createOrder(data: {
    items: CartItem[];
    shippingAddress: Address;
    paymentMethod: 'razorpay' | 'cod';
    couponCode?: string;
  }): Promise<Order> {
    return apiRequest('/orders', { method: 'POST', body: data });
  }
  requestCancellation(orderId: string, reason: string): Promise<Order> {
    return apiRequest(`/orders/${orderId}/cancel`, { method: 'POST', body: { reason } });
  }
  requestReturn(orderId: string, reason: string): Promise<Order> {
    return apiRequest(`/orders/${orderId}/return`, { method: 'POST', body: { reason } });
  }
  getAll(filters: OrderFilters = {}): Promise<PaginatedResponse<Order>> {
    return apiRequest('/admin/orders', { params: { ...filters } });
  }
  getById(id: string): Promise<Order | null> {
    return apiRequest(`/admin/orders/${id}`);
  }
  updateStatus(id: string, status: FulfillmentStatus, note?: string): Promise<Order> {
    return apiRequest(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status, note } });
  }
  updatePaymentStatus(id: string, status: PaymentStatus): Promise<Order> {
    return apiRequest(`/admin/orders/${id}/payment-status`, { method: 'PATCH', body: { status } });
  }
  updateRefundStatus(id: string, status: RefundStatus, note?: string): Promise<Order> {
    return apiRequest(`/admin/orders/${id}/refund-status`, { method: 'PATCH', body: { status, note } });
  }
}

export class ApiPaymentService implements IPaymentService {
  createRazorpayOrder(orderId: string): Promise<IRazorpayCreateOrderResponse> {
    return apiRequest('/payments/razorpay/create-order', { method: 'POST', body: { orderId } });
  }
  verifyPayment(data: IRazorpayVerifyPayload): Promise<{ verified: boolean; order: Order }> {
    return apiRequest('/payments/razorpay/verify', { method: 'POST', body: data });
  }
}

export class ApiCouponService implements ICouponService, IAdminCouponService {
  validate(code: string, subtotalPaise: Paise, items?: CartItem[]) {
    return apiRequest<{ valid: boolean; discount: Paise; message: string }>('/coupons/validate', {
      method: 'POST',
      body: { code, subtotalPaise, items },
    });
  }
  getAll(): Promise<Coupon[]> {
    return apiRequest('/admin/coupons');
  }
  create(data: Omit<Coupon, 'id' | 'usedCount' | 'createdAt' | 'updatedAt'>): Promise<Coupon> {
    return apiRequest('/admin/coupons', { method: 'POST', body: data });
  }
  update(id: string, data: Partial<Coupon>): Promise<Coupon> {
    return apiRequest(`/admin/coupons/${id}`, { method: 'PATCH', body: data });
  }
  delete(id: string): Promise<void> {
    return apiRequest(`/admin/coupons/${id}`, { method: 'DELETE' });
  }
}

export class ApiBannerService implements IBannerService, IAdminBannerService {
  getActive(placement?: BannerPlacement): Promise<Banner[]> {
    const params = placement ? { placement } : undefined;
    return apiRequest('/banners', { params });
  }
  getAll(placement?: BannerPlacement): Promise<Banner[]> {
    const params = placement ? { placement } : undefined;
    return apiRequest('/admin/banners', { params });
  }
  create(data: Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>): Promise<Banner> {
    return apiRequest('/admin/banners', { method: 'POST', body: data });
  }
  update(id: string, data: Partial<Banner>): Promise<Banner> {
    return apiRequest(`/admin/banners/${id}`, { method: 'PATCH', body: data });
  }
  delete(id: string): Promise<void> {
    return apiRequest(`/admin/banners/${id}`, { method: 'DELETE' });
  }
  reorder(ids: string[]): Promise<void> {
    return apiRequest('/admin/banners/reorder', { method: 'POST', body: { ids } });
  }
}

export class ApiReviewService implements IReviewService {
  getAll(filters?: ReviewFilters): Promise<ReviewsResponse> {
    return apiRequest('/reviews', { params: filters ? { ...filters } : undefined });
  }

  submit(data: ReviewSubmitData): Promise<Review> {
    const formData = new FormData();
    if (data.productId) formData.append('productId', data.productId);
    formData.append('displayName', data.displayName);
    formData.append('rating', String(data.rating));
    formData.append('title', data.title);
    formData.append('body', data.body);
    if (data.media) {
      data.media.forEach((file) => formData.append('media[]', file));
    }
    return apiRequest('/reviews', { method: 'POST', body: formData });
  }

  getMyReviews(): Promise<Review[]> {
    return apiRequest('/reviews/me');
  }
}

export class ApiAdminReviewService implements IAdminReviewService {
  getAll(filters?: ReviewFilters): Promise<{
    data: Review[];
    counts: Record<string, number>;
    meta: { currentPage: number; lastPage: number; perPage: number; total: number };
  }> {
    return apiRequest('/admin/reviews', { params: filters ? { ...filters } : undefined });
  }

  getById(id: string): Promise<Review | null> {
    return apiRequest(`/admin/reviews/${id}`);
  }

  updateStatus(id: string, status: ReviewStatus, adminNotes?: string): Promise<Review> {
    return apiRequest(`/admin/reviews/${id}/status`, {
      method: 'PATCH',
      body: { status, adminNotes },
    });
  }

  update(id: string, data: Partial<Review>): Promise<Review> {
    return apiRequest(`/admin/reviews/${id}`, {
      method: 'PATCH',
      body: data,
    });
  }

  delete(id: string): Promise<void> {
    return apiRequest(`/admin/reviews/${id}`, { method: 'DELETE' });
  }
}

export class ApiContentService implements IContentService, IAdminContentService {
  getAnnouncements(): Promise<AnnouncementBar[]> {
    return apiRequest<{ announcements: AnnouncementBar[] }>('/content/homepage').then(
      (r) => r.announcements,
    );
  }
  getAllAnnouncements(): Promise<AnnouncementBar[]> {
    return apiRequest('/admin/content/announcements');
  }
  createAnnouncement(data: Omit<AnnouncementBar, 'id'>): Promise<AnnouncementBar> {
    return apiRequest('/admin/content/announcements', { method: 'POST', body: data });
  }
  updateAnnouncement(id: string, data: Partial<AnnouncementBar>): Promise<AnnouncementBar> {
    return apiRequest(`/admin/content/announcements/${id}`, { method: 'PATCH', body: data });
  }
  deleteAnnouncement(id: string): Promise<void> {
    return apiRequest(`/admin/content/announcements/${id}`, { method: 'DELETE' });
  }
  getHomepageSections(): Promise<HomepageSection[]> {
    return apiRequest<{ sections: HomepageSection[] }>('/content/homepage').then((r) => r.sections);
  }
  updateHomepageSection(id: string, data: Partial<HomepageSection>): Promise<HomepageSection> {
    return apiRequest(`/admin/content/${id}`, { method: 'PATCH', body: data });
  }
  reorderHomepageSections(ids: string[]): Promise<void> {
    return apiRequest('/admin/content/sections/reorder', { method: 'POST', body: { ids } });
  }
  getFAQs(): Promise<FAQ[]> {
    return apiRequest<{ faqs: FAQ[] }>('/content/homepage').then((r) => r.faqs);
  }
  getAllFAQs(): Promise<FAQ[]> {
    return apiRequest('/admin/content/faqs');
  }
  createFAQ(data: Omit<FAQ, 'id'>): Promise<FAQ> {
    return apiRequest('/admin/content/faqs', { method: 'POST', body: data });
  }
  updateFAQ(id: string, data: Partial<FAQ>): Promise<FAQ> {
    return apiRequest(`/admin/content/faqs/${id}`, { method: 'PATCH', body: data });
  }
  deleteFAQ(id: string): Promise<void> {
    return apiRequest(`/admin/content/faqs/${id}`, { method: 'DELETE' });
  }
  getPolicy(slug: string): Promise<PolicyPage | null> {
    return apiRequest(`/content/policies/${slug}`);
  }
  getAllPolicies(): Promise<PolicyPage[]> {
    return apiRequest('/admin/content/policies');
  }
  updatePolicy(slug: string, data: Partial<PolicyPage>): Promise<PolicyPage> {
    return apiRequest(`/admin/content/policies/${slug}`, { method: 'PATCH', body: data });
  }
  getBrandContent(): Promise<BrandContent> {
    return apiRequest('/content/brand');
  }
  updateBrandContent(data: Partial<BrandContent>): Promise<BrandContent> {
    return apiRequest('/admin/content/brand', { method: 'PATCH', body: data });
  }
}

export class ApiAuthService implements IAuthService {
  async login(email: string, password: string): Promise<Customer> {
    await initCsrfCookie();
    return apiRequest('/auth/login', { method: 'POST', body: { email, password } });
  }
  async register(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    passwordConfirmation?: string;
  }): Promise<Customer> {
    await initCsrfCookie();
    return apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        password_confirmation: data.passwordConfirmation ?? data.password,
      },
    });
  }
  async logout(): Promise<void> {
    await apiRequest('/auth/logout', { method: 'POST' });
  }
  getProfile(): Promise<Customer | null> {
    return apiRequest('/auth/session');
  }
  updateProfile(data: Partial<Customer>): Promise<Customer> {
    return apiRequest('/auth/me', { method: 'PATCH', body: data });
  }
  changePassword(oldPassword: string, newPassword: string): Promise<void> {
    return apiRequest('/auth/password', { method: 'PATCH', body: { oldPassword, newPassword } });
  }
  getGoogleStatus(): Promise<{ configured: boolean }> {
    return apiRequest('/auth/google/status');
  }
  getPendingGoogleLink(): Promise<{ pending: boolean; email?: string }> {
    return apiRequest('/auth/google/pending-link');
  }
  async confirmGoogleLink(password: string): Promise<{ customer: Customer; redirect?: string }> {
    await initCsrfCookie();
    return apiRequest('/auth/google/confirm-link', { method: 'POST', body: { password } });
  }
  cancelGoogleLink(): Promise<void> {
    return apiRequest('/auth/google/cancel-link', { method: 'POST' });
  }
}

export class ApiAdminAuthService implements IAdminAuthService {
  async login(identifier: string, password: string): Promise<AdminUser> {
    await initCsrfCookie();
    return apiRequest('/admin/auth/login', { method: 'POST', body: { email: identifier, password } });
  }
  async logout(): Promise<void> {
    await apiRequest('/admin/auth/logout', { method: 'POST' });
  }
  getProfile(): Promise<AdminUser | null> {
    return apiRequest('/admin/auth/session');
  }
  isSessionExpired(): boolean {
    return false;
  }
}

export class ApiSettingsService implements ISettingsService, IAdminSettingsService {
  getPublic(): Promise<SiteSettings> {
    return apiRequest('/settings/public');
  }
  update(data: Partial<SiteSettings>): Promise<SiteSettings> {
    return apiRequest('/admin/settings', { method: 'PATCH', body: data });
  }
}

export class ApiDashboardService implements IDashboardService {
  getStats(dateFrom?: string, dateTo?: string): Promise<DashboardStats> {
    return apiRequest('/admin/dashboard', { params: { dateFrom, dateTo } });
  }
  getRevenueChart(dateFrom?: string, dateTo?: string): Promise<RevenueDataPoint[]> {
    return apiRequest('/admin/dashboard/revenue', { params: { dateFrom, dateTo } });
  }
  getTopProducts(limit = 5): Promise<TopProduct[]> {
    return apiRequest('/admin/dashboard/top-products', { params: { limit } });
  }
  getRecentActivity(limit = 10): Promise<AdminActivity[]> {
    return apiRequest('/admin/dashboard/activity', { params: { limit } });
  }
}

export class ApiMediaService implements IMediaService {
  async uploadDetailed(file: File, options?: MediaUploadOptions): Promise<MediaUploadResult> {
    const fd = new FormData();
    fd.append('file', file);
    if (options?.folder) fd.append('folder', options.folder);
    if (options?.target) fd.append('target', options.target);
    return apiRequest<MediaUploadResult>('/admin/media', { method: 'POST', body: fd });
  }
  async upload(file: File, options?: MediaUploadOptions): Promise<string> {
    const res = await this.uploadDetailed(file, options);
    return res.url;
  }
  delete(url: string): Promise<void> {
    return apiRequest('/admin/media', { method: 'DELETE', body: { url } });
  }
}

export class ApiWishlistService implements IWishlistService {
  getAll(): Promise<Product[]> {
    return apiRequest('/wishlist');
  }
  async getIds(): Promise<string[]> {
    const items = await this.getAll();
    return items.map((p) => p.id);
  }
  add(productId: string): Promise<void> {
    return apiRequest('/wishlist', { method: 'POST', body: { productId } });
  }
  remove(productId: string): Promise<void> {
    return apiRequest(`/wishlist/${productId}`, { method: 'DELETE' });
  }
  async isInWishlist(productId: string): Promise<boolean> {
    const ids = await this.getIds();
    return ids.includes(productId);
  }
}

export class ApiCustomerService implements IAdminCustomerService {
  getAll(filters?: { search?: string; page?: number; perPage?: number }): Promise<PaginatedResponse<Customer>> {
    return apiRequest('/admin/customers', { params: { ...filters } });
  }
  getById(id: string): Promise<Customer | null> {
    return apiRequest(`/admin/customers/${id}`);
  }
}
