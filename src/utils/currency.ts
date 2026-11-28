/**
 * Yoginee Healthcare — Currency & Pricing Utilities
 * All monetary math uses integer paise to avoid floating-point errors.
 */

import type { Paise } from '../types';

/** Convert rupees (float) to paise (integer). */
export function rupeesToPaise(rupees: number): Paise {
  return Math.round(rupees * 100);
}

/** Convert paise (integer) to rupees (float). */
export function paiseToRupees(paise: Paise): number {
  return paise / 100;
}

/**
 * Format paise as Indian currency string.
 * e.g. 59900 → "₹599.00", 149900 → "₹1,499.00"
 */
export function formatPrice(paise: Paise): string {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rupees);
}

/** Format paise with decimals. */
export function formatPriceDecimal(paise: Paise): string {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/** Calculate discount percentage from MRP and selling price (both paise). */
export function calcDiscountPercent(mrpPaise: Paise, pricePaise: Paise): number {
  if (mrpPaise <= 0 || pricePaise >= mrpPaise) return 0;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}

/** Multiply paise by quantity. */
export function lineTotal(pricePaise: Paise, quantity: number): Paise {
  return pricePaise * quantity;
}

/** Calculate coupon discount in paise. */
export function calculateCouponDiscount(
  subtotalPaise: Paise,
  discountType: 'percentage' | 'fixed',
  discountValue: number,
  maxDiscountPaise?: Paise,
): Paise {
  let discount: Paise;
  if (discountType === 'percentage') {
    discount = Math.round((subtotalPaise * discountValue) / 100);
  } else {
    discount = discountValue; // already in paise
  }
  if (maxDiscountPaise && discount > maxDiscountPaise) {
    discount = maxDiscountPaise;
  }
  return Math.min(discount, subtotalPaise); // never exceed subtotal
}
