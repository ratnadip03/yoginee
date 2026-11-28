/**
 * Service Contracts — Interfaces that both mock and API implementations follow.
 * UI components import ONLY through the service factory and hooks, never mock or API modules directly.
 */

import type {
  Product, Category, Banner, BannerPlacement, Cart, CartItem, Coupon, Order,
  Customer, AdminUser, SiteSettings, AnnouncementBar, HomepageSection,
  FAQ, PolicyPage, BrandContent, DashboardStats, RevenueDataPoint, TopProduct,
  AdminActivity, PaginatedResponse, Address, FulfillmentStatus,
  PaymentStatus, RefundStatus, Paise, Review, ReviewStatus, ReviewsResponse,
} from '../../types';

// ── Filters & Params ────────────────────────
export interface ProductFilters {
  categoryId?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  hasDiscount?: boolean;
  status?: Product['status'];
  sort?: 'price_asc' | 'price_desc' | 'newest' | 'popular';
  page?: number;
  perPage?: number;
}

export interface OrderFilters {
  status?: FulfillmentStatus;
  paymentStatus?: PaymentStatus;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  perPage?: number;
}

// ── Auth Service ────────────────────────────
export interface IAuthService {
  login(email: string, password: string): Promise<Customer>;
  register(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    passwordConfirmation?: string;
  }): Promise<Customer>;
  logout(): Promise<void>;
  getProfile(): Promise<Customer | null>;
  updateProfile(data: Partial<Customer>): Promise<Customer>;
  changePassword(oldPassword: string, newPassword: string): Promise<void>;
  getGoogleStatus(): Promise<{ configured: boolean }>;
  getPendingGoogleLink(): Promise<{ pending: boolean; email?: string }>;
  confirmGoogleLink(password: string): Promise<{ customer: Customer; redirect?: string }>;
  cancelGoogleLink(): Promise<void>;
}

export interface IAdminAuthService {
  login(identifier: string, password: string): Promise<AdminUser>;
  logout(): Promise<void>;
  getProfile(): Promise<AdminUser | null>;
  isSessionExpired(): boolean;
}

// ── Product Service ─────────────────────────
export interface IProductService {
  getAll(filters?: ProductFilters): Promise<PaginatedResponse<Product>>;
  getBySlug(slug: string): Promise<Product | null>;
  getById(id: string): Promise<Product | null>;
  getFeatured(): Promise<Product[]>;
  getBestSellers(): Promise<Product[]>;
  getNewArrivals(): Promise<Product[]>;
  getRelated(productId: string): Promise<Product[]>;
  search(query: string): Promise<Product[]>;
}

export interface IAdminProductService extends IProductService {
  create(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product>;
  update(id: string, data: Partial<Product>): Promise<Product>;
  delete(id: string): Promise<void>;
  updateStock(id: string, stock: number): Promise<Product>;
  toggleVisibility(id: string): Promise<Product>;
}

// ── Category Service ────────────────────────
export interface ICategoryService {
  getAll(): Promise<Category[]>;
  getBySlug(slug: string): Promise<Category | null>;
}

export interface IAdminCategoryService extends ICategoryService {
  getAllAdmin(): Promise<Category[]>;
  create(data: Omit<Category, 'id' | 'createdAt' | 'updatedAt' | 'productCount'>): Promise<Category>;
  update(id: string, data: Partial<Category>): Promise<Category>;
  delete(id: string): Promise<void>;
  reorder(ids: string[]): Promise<void>;
}

// ── Cart Service ────────────────────────────
export interface ICartService {
  getCart(): Promise<Cart>;
  addItem(productId: string, variantId?: string, quantity?: number): Promise<Cart>;
  updateQuantity(itemId: string, quantity: number): Promise<Cart>;
  removeItem(itemId: string): Promise<Cart>;
  applyCoupon(code: string): Promise<Cart>;
  removeCoupon(): Promise<Cart>;
  clearCart(): Promise<Cart>;
  revalidateCart(): Promise<Cart>;
}

// ── Wishlist Service ────────────────────────
export interface IWishlistService {
  getAll(): Promise<Product[]>;
  getIds(): Promise<string[]>;
  add(productId: string): Promise<void>;
  remove(productId: string): Promise<void>;
  isInWishlist(productId: string): Promise<boolean>;
}

// ── Order Service ───────────────────────────
export interface CheckoutValidationResult {
  valid: boolean;
  cart: Cart;
  errors: string[];
  priceChanged: boolean;
}

export interface IOrderService {
  getMyOrders(): Promise<Order[]>;
  getOrderById(id: string): Promise<Order | null>;
  validateCheckout(couponCode?: string): Promise<CheckoutValidationResult>;
  createOrder(data: {
    items: CartItem[];
    shippingAddress: Address;
    paymentMethod: 'razorpay' | 'cod';
    couponCode?: string;
  }): Promise<Order>;
  requestCancellation(orderId: string, reason: string): Promise<Order>;
  requestReturn(orderId: string, reason: string): Promise<Order>;
}

export interface IAdminOrderService {
  getAll(filters?: OrderFilters): Promise<PaginatedResponse<Order>>;
  getById(id: string): Promise<Order | null>;
  updateStatus(id: string, status: FulfillmentStatus, note?: string): Promise<Order>;
  updatePaymentStatus(id: string, status: PaymentStatus): Promise<Order>;
  updateRefundStatus(id: string, status: RefundStatus, note?: string): Promise<Order>;
}

// ── Coupon Service ──────────────────────────
export interface ICouponService {
  validate(
    code: string,
    subtotalPaise: Paise,
    items?: CartItem[],
  ): Promise<{ valid: boolean; discount: Paise; message: string }>;
}

export interface IAdminCouponService {
  getAll(): Promise<Coupon[]>;
  create(data: Omit<Coupon, 'id' | 'usedCount' | 'createdAt' | 'updatedAt'>): Promise<Coupon>;
  update(id: string, data: Partial<Coupon>): Promise<Coupon>;
  delete(id: string): Promise<void>;
}

// ── Banner Service ──────────────────────────
export interface IBannerService {
  getActive(placement?: BannerPlacement): Promise<Banner[]>;
}

export interface IAdminBannerService {
  getAll(placement?: BannerPlacement): Promise<Banner[]>;
  create(data: Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>): Promise<Banner>;
  update(id: string, data: Partial<Banner>): Promise<Banner>;
  delete(id: string): Promise<void>;
  reorder(ids: string[]): Promise<void>;
}

export type { ReviewStatus, Review, ReviewsResponse } from '../../types';

// ── Customer Reviews Service ────────────────
export interface ReviewFilters {
  productId?: string;
  featuredOnly?: boolean;
  status?: ReviewStatus;
  search?: string;
  page?: number;
  perPage?: number;
}

export interface ReviewSubmitData {
  productId?: string;
  displayName: string;
  rating: number;
  title: string;
  body: string;
  media?: File[];
}

export interface IReviewService {
  getAll(filters?: ReviewFilters): Promise<ReviewsResponse>;
  submit(data: ReviewSubmitData): Promise<Review>;
  getMyReviews(): Promise<Review[]>;
}

export interface IAdminReviewService {
  getAll(filters?: ReviewFilters): Promise<{
    data: Review[];
    counts: Record<string, number>;
    meta: { currentPage: number; lastPage: number; perPage: number; total: number };
  }>;
  getById(id: string): Promise<Review | null>;
  updateStatus(id: string, status: ReviewStatus, adminNotes?: string): Promise<Review>;
  update(id: string, data: Partial<Review>): Promise<Review>;
  delete(id: string): Promise<void>;
}

// ── Content Service ─────────────────────────
export interface IContentService {
  getAnnouncements(): Promise<AnnouncementBar[]>;
  getHomepageSections(): Promise<HomepageSection[]>;
  getFAQs(): Promise<FAQ[]>;
  getPolicy(slug: string): Promise<PolicyPage | null>;
  getAllPolicies(): Promise<PolicyPage[]>;
  getBrandContent(): Promise<BrandContent>;
}

export interface IAdminContentService extends IContentService {
  getAllAnnouncements(): Promise<AnnouncementBar[]>;
  updateAnnouncement(id: string, data: Partial<AnnouncementBar>): Promise<AnnouncementBar>;
  createAnnouncement(data: Omit<AnnouncementBar, 'id'>): Promise<AnnouncementBar>;
  deleteAnnouncement(id: string): Promise<void>;
  updateHomepageSection(id: string, data: Partial<HomepageSection>): Promise<HomepageSection>;
  reorderHomepageSections(ids: string[]): Promise<void>;
  getAllFAQs(): Promise<FAQ[]>;
  updateFAQ(id: string, data: Partial<FAQ>): Promise<FAQ>;
  createFAQ(data: Omit<FAQ, 'id'>): Promise<FAQ>;
  deleteFAQ(id: string): Promise<void>;
  updatePolicy(slug: string, data: Partial<PolicyPage>): Promise<PolicyPage>;
  updateBrandContent(data: Partial<BrandContent>): Promise<BrandContent>;
}

// ── Settings Service ────────────────────────
export interface ISettingsService {
  getPublic(): Promise<SiteSettings>;
}

export interface IAdminSettingsService extends ISettingsService {
  update(data: Partial<SiteSettings>): Promise<SiteSettings>;
}

// ── Payment Service ─────────────────────────
export interface IRazorpayCreateOrderResponse {
  razorpayOrderId: string;
  amountPaise: Paise;
  currency: 'INR';
  keyId: string;
  orderNumber: string;
}

export interface IRazorpayVerifyPayload {
  orderId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface IPaymentService {
  createRazorpayOrder(orderId: string): Promise<IRazorpayCreateOrderResponse>;
  verifyPayment(data: IRazorpayVerifyPayload): Promise<{ verified: boolean; order: Order }>;
}

// ── Customer Service (Admin) ────────────────
export interface IAdminCustomerService {
  getAll(filters?: { search?: string; page?: number; perPage?: number }): Promise<PaginatedResponse<Customer>>;
  getById(id: string): Promise<Customer | null>;
}

// ── Dashboard Service ───────────────────────
export interface IDashboardService {
  getStats(dateFrom?: string, dateTo?: string): Promise<DashboardStats>;
  getRevenueChart(dateFrom?: string, dateTo?: string): Promise<RevenueDataPoint[]>;
  getTopProducts(limit?: number): Promise<TopProduct[]>;
  getRecentActivity(limit?: number): Promise<AdminActivity[]>;
}

// ── Media Service ───────────────────────────
export interface MediaUploadOptions {
  folder?: 'banners' | 'products' | 'categories' | 'brand' | 'uploads';
  target?: 'desktop' | 'mobile' | 'poster';
}

export interface MediaUploadResult {
  url: string;
  path?: string;
  width?: number | null;
  height?: number | null;
  mimeType?: string;
  sizeBytes?: number;
  dimensionWarning?: string | null;
}

export interface IMediaService {
  upload(file: File, options?: MediaUploadOptions): Promise<string>;
  uploadDetailed?(file: File, options?: MediaUploadOptions): Promise<MediaUploadResult>;
  delete(url: string): Promise<void>;
}
