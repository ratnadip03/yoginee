import { isMockMode } from '../config';
import {
  ApiAdminAuthService, ApiAdminReviewService, ApiAuthService, ApiBannerService, ApiCartService,
  ApiCategoryService, ApiContentService, ApiCouponService, ApiCustomerService,
  ApiDashboardService, ApiMediaService, ApiOrderService, ApiPaymentService,
  ApiProductService, ApiReviewService, ApiSettingsService, ApiWishlistService,
} from './api/apiServices';
import type {
  IAdminAuthService, IAdminBannerService, IAdminCategoryService, IAdminContentService,
  IAdminCouponService, IAdminCustomerService, IAdminOrderService, IAdminProductService,
  IAdminReviewService, IAdminSettingsService, IAuthService, IBannerService, ICartService, ICategoryService,
  IContentService, ICouponService, IDashboardService, IMediaService, IOrderService,
  IPaymentService, IProductService, IReviewService, ISettingsService, IWishlistService,
} from './contracts';
import { MockAdminAuthService, MockAuthService } from './mock/mockAuthService';
import { MockBannerService } from './mock/mockBannerService';
import { MockCartService } from './mock/mockCartService';
import { MockCategoryService } from './mock/mockCategoryService';
import { MockContentService } from './mock/mockContentService';
import { MockCouponService } from './mock/mockCouponService';
import { MockCustomerService } from './mock/mockCustomerService';
import { MockDashboardService } from './mock/mockDashboardService';
import { MockMediaService } from './mock/mockMediaService';
import { MockOrderService } from './mock/mockOrderService';
import { MockPaymentService } from './mock/mockPaymentService';
import { MockProductService } from './mock/mockProductService';
import { MockAdminReviewService, MockReviewService } from './mock/mockReviewService';
import { MockSettingsService } from './mock/mockSettingsService';
import { MockWishlistService } from './mock/mockWishlistService';

// Singletons cached per data mode
const mockProduct = new MockProductService(false);
const mockAdminProduct = new MockProductService(true);
const mockCategory = new MockCategoryService();
const mockCart = new MockCartService();
const mockOrder = new MockOrderService();
const mockPayment = new MockPaymentService();
const mockBanner = new MockBannerService();
const mockContent = new MockContentService();
const mockCoupon = new MockCouponService();
const mockAuth = new MockAuthService();
const mockAdminAuth = new MockAdminAuthService();
const mockSettings = new MockSettingsService();
const mockDashboard = new MockDashboardService();
const mockMedia = new MockMediaService();
const mockWishlist = new MockWishlistService();
const mockCustomer = new MockCustomerService();
const mockReview = new MockReviewService();
const mockAdminReview = new MockAdminReviewService();

const apiProduct = new ApiProductService(false);
const apiAdminProduct = new ApiProductService(true);
const apiCategory = new ApiCategoryService();
const apiCart = new ApiCartService();
const apiOrder = new ApiOrderService();
const apiPayment = new ApiPaymentService();
const apiBanner = new ApiBannerService();
const apiContent = new ApiContentService();
const apiCoupon = new ApiCouponService();
const apiAuth = new ApiAuthService();
const apiAdminAuth = new ApiAdminAuthService();
const apiSettings = new ApiSettingsService();
const apiDashboard = new ApiDashboardService();
const apiMedia = new ApiMediaService();
const apiWishlist = new ApiWishlistService();
const apiCustomer = new ApiCustomerService();
const apiReview = new ApiReviewService();
const apiAdminReview = new ApiAdminReviewService();

export const getProductService = (): IProductService => (isMockMode() ? mockProduct : apiProduct);
export const getAdminProductService = (): IAdminProductService =>
  isMockMode() ? mockAdminProduct : apiAdminProduct;

export const getCategoryService = (): ICategoryService => (isMockMode() ? mockCategory : apiCategory);
export const getAdminCategoryService = (): IAdminCategoryService =>
  isMockMode() ? mockCategory : apiCategory;

export const getCartService = (): ICartService => (isMockMode() ? mockCart : apiCart);
export const getOrderService = (): IOrderService => (isMockMode() ? mockOrder : apiOrder);
export const getAdminOrderService = (): IAdminOrderService => (isMockMode() ? mockOrder : apiOrder);
export const getPaymentService = (): IPaymentService => (isMockMode() ? mockPayment : apiPayment);

export const getBannerService = (): IBannerService => (isMockMode() ? mockBanner : apiBanner);
export const getAdminBannerService = (): IAdminBannerService =>
  isMockMode() ? mockBanner : apiBanner;

export const getContentService = (): IContentService => (isMockMode() ? mockContent : apiContent);
export const getAdminContentService = (): IAdminContentService =>
  isMockMode() ? mockContent : apiContent;

export const getCouponService = (): ICouponService => (isMockMode() ? mockCoupon : apiCoupon);
export const getAdminCouponService = (): IAdminCouponService =>
  isMockMode() ? mockCoupon : apiCoupon;

export const getAuthService = (): IAuthService => (isMockMode() ? mockAuth : apiAuth);
export const getAdminAuthService = (): IAdminAuthService =>
  isMockMode() ? mockAdminAuth : apiAdminAuth;

export const getSettingsService = (): ISettingsService => (isMockMode() ? mockSettings : apiSettings);
export const getAdminSettingsService = (): IAdminSettingsService =>
  isMockMode() ? mockSettings : apiSettings;

export const getDashboardService = (): IDashboardService =>
  isMockMode() ? mockDashboard : apiDashboard;

export const getMediaService = (): IMediaService => (isMockMode() ? mockMedia : apiMedia);
export const getWishlistService = (): IWishlistService => (isMockMode() ? mockWishlist : apiWishlist);
export const getAdminCustomerService = (): IAdminCustomerService =>
  isMockMode() ? mockCustomer : apiCustomer;

export const getReviewService = (): IReviewService => (isMockMode() ? mockReview : apiReview);
export const getAdminReviewService = (): IAdminReviewService =>
  isMockMode() ? mockAdminReview : apiAdminReview;
