import { describe, expect, it, vi } from 'vitest';
import {
  calcDiscountPercent,
  calculateCouponDiscount,
  formatPrice,
  lineTotal,
  paiseToRupees,
  rupeesToPaise,
} from '../src/utils/currency';
import {
  canCustomerCancelOrder,
  canCustomerRequestReturn,
  canTransitionOrderStatus,
} from '../src/utils/orderStatus';
import { ApiAdminAuthService, ApiProductService } from '../src/services/api/apiServices';
import { HttpClientError } from '../src/services/api/httpClient';

describe('Currency & Pricing Utilities (Integer Paise)', () => {
  it('converts rupees to paise cleanly without floating point drift', () => {
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(499)).toBe(49900);
    expect(paiseToRupees(44900)).toBe(449);
  });

  it('formats Indian currency correctly', () => {
    expect(formatPrice(44900)).toBe('₹449');
    expect(formatPrice(149900)).toBe('₹1,499');
  });

  it('calculates discount percentage accurately', () => {
    expect(calcDiscountPercent(59900, 44900)).toBe(25);
    expect(calcDiscountPercent(49900, 49900)).toBe(0);
    expect(calcDiscountPercent(0, 10000)).toBe(0);
  });

  it('computes line totals accurately', () => {
    expect(lineTotal(44900, 3)).toBe(134700);
  });
});

describe('Coupon Discount Calculations', () => {
  it('calculates percentage coupon with max cap', () => {
    expect(calculateCouponDiscount(100000, 'percentage', 10, 20000)).toBe(10000);
    expect(calculateCouponDiscount(300000, 'percentage', 10, 20000)).toBe(20000);
  });

  it('calculates fixed coupon and never exceeds subtotal', () => {
    expect(calculateCouponDiscount(50000, 'fixed', 5000)).toBe(5000);
    expect(calculateCouponDiscount(3000, 'fixed', 5000)).toBe(3000);
  });
});

describe('Order Fulfillment Transitions & Eligibility', () => {
  it('enforces valid sequential and cancellation transitions', () => {
    expect(canTransitionOrderStatus('placed', 'confirmed')).toBe(true);
    expect(canTransitionOrderStatus('confirmed', 'packed')).toBe(true);
    expect(canTransitionOrderStatus('packed', 'shipped')).toBe(true);
    expect(canTransitionOrderStatus('shipped', 'out_for_delivery')).toBe(true);
    expect(canTransitionOrderStatus('out_for_delivery', 'delivered')).toBe(true);
    expect(canTransitionOrderStatus('delivered', 'return_requested')).toBe(true);
    expect(canTransitionOrderStatus('return_requested', 'returned')).toBe(true);
  });

  it('rejects backward or invalid transitions', () => {
    expect(canTransitionOrderStatus('delivered', 'packed')).toBe(false);
    expect(canTransitionOrderStatus('cancelled', 'confirmed')).toBe(false);
    expect(canTransitionOrderStatus('placed', 'placed')).toBe(false);
  });

  it('checks customer cancel & return eligibility', () => {
    expect(canCustomerCancelOrder('placed')).toBe(true);
    expect(canCustomerCancelOrder('packed')).toBe(true);
    expect(canCustomerCancelOrder('shipped')).toBe(false);
    expect(canCustomerRequestReturn('delivered')).toBe(true);
    expect(canCustomerRequestReturn('placed')).toBe(false);
  });
});

describe('API Mode Security (No Silent Fallback)', () => {
  it('throws HttpClientError when backend is unreachable in API mode', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('ECONNREFUSED'));
    vi.stubGlobal('window', { location: { origin: 'http://localhost:5173' } });

    const apiAuth = new ApiAdminAuthService();
    await expect(apiAuth.login('admin@yoginee.com', 'admin123')).rejects.toThrow(
      /Unable to reach/i,
    );

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network down'));
    const apiProd = new ApiProductService();
    await expect(apiProd.getAll()).rejects.toBeInstanceOf(HttpClientError);

    fetchSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});
