/**
 * Centralized Order Status & Transition Rules
 * Used by both Storefront tracking and Admin order management.
 */

import type { FulfillmentStatus, PaymentStatus, RefundStatus } from '../types';

export const FULFILLMENT_FLOW: FulfillmentStatus[] = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
];

export const FULFILLMENT_LABELS: Record<FulfillmentStatus, string> = {
  placed: 'Order Placed',
  confirmed: 'Order Confirmed',
  packed: 'Order Packed',
  shipped: 'Order Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  return_requested: 'Return Requested',
  returned: 'Returned',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
};

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  none: 'No Refund',
  requested: 'Refund Requested',
  processing: 'Refund Processing',
  refunded: 'Refunded',
};

/** Valid next fulfillment statuses from a given status */
export const ALLOWED_STATUS_TRANSITIONS: Record<FulfillmentStatus, FulfillmentStatus[]> = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: ['return_requested'],
  cancelled: [],
  return_requested: ['returned'],
  returned: [],
};

export function canTransitionOrderStatus(
  from: FulfillmentStatus,
  to: FulfillmentStatus,
): boolean {
  if (from === to) return false;
  return ALLOWED_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canCustomerCancelOrder(status: FulfillmentStatus): boolean {
  return status === 'placed' || status === 'confirmed' || status === 'packed';
}

export function canCustomerRequestReturn(status: FulfillmentStatus): boolean {
  return status === 'delivered';
}
