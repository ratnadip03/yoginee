import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Check, Clock, Info, RotateCcw, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { ProductVisual } from '../../components/product';
import { Badge, Button, EmptyState, Modal, Skeleton, StatusBadge, Textarea } from '../../components/ui';
import { useOrder } from '../../hooks';
import { getOrderService } from '../../services';
import {
  canCustomerCancelOrder, canCustomerRequestReturn, cn, formatDateTime, formatPrice,
  FULFILLMENT_FLOW, FULFILLMENT_LABELS, PAYMENT_STATUS_LABELS, REFUND_STATUS_LABELS,
} from '../../utils';

export const OrderDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const { data: order, isLoading } = useOrder(id);

  const [actionModal, setActionModal] = useState<'cancel' | 'return' | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 space-y-4">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState title="Order not found" description="Check your order number and try again." />
      </div>
    );
  }

  const currentFlowIndex = FULFILLMENT_FLOW.indexOf(order.fulfillmentStatus);
  const isSpecialState =
    order.fulfillmentStatus === 'cancelled' ||
    order.fulfillmentStatus === 'return_requested' ||
    order.fulfillmentStatus === 'returned';

  const handleAction = async () => {
    if (!actionModal) return;
    setSubmitting(true);
    try {
      const svc = getOrderService();
      if (actionModal === 'cancel') {
        await svc.requestCancellation(order.id, reason);
        toast.success('Order cancelled');
      } else {
        await svc.requestReturn(order.id, reason);
        toast.success('Return request submitted');
      }
      await queryClient.invalidateQueries({ queryKey: ['order', id] });
      await queryClient.invalidateQueries({ queryKey: ['orders', 'mine'] });
      setActionModal(null);
      setReason('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <Link
        to="/account/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Orders
      </Link>

      {/* Header */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-text-primary">{order.orderNumber}</h1>
            <StatusBadge status={order.fulfillmentStatus} />
            {order.isDemoOrder && <Badge variant="gold">Demo Order</Badge>}
          </div>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canCustomerCancelOrder(order.fulfillmentStatus) && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<XCircle className="h-4 w-4 text-error" />}
              onClick={() => setActionModal('cancel')}
            >
              Cancel Order
            </Button>
          )}
          {canCustomerRequestReturn(order.fulfillmentStatus) && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setActionModal('return')}
            >
              Request Return
            </Button>
          )}
        </div>
      </div>

      {/* Manual Tracking Timeline */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-text-primary font-sans">Order Tracking Progress</h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-primary bg-cream px-3 py-1 rounded-full border border-border">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Manually updated by Yoginee Healthcare (Not live GPS)
          </span>
        </div>

        {isSpecialState ? (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3 text-sm text-amber-900">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Current Fulfillment Status: {FULFILLMENT_LABELS[order.fulfillmentStatus]}
              </p>
              {order.refundNote && <p className="text-xs mt-0.5">Note: {order.refundNote}</p>}
            </div>
          </div>
        ) : (
          <div className="relative pt-2 pb-4 overflow-x-auto">
            <div className="min-w-[540px] flex items-start justify-between relative">
              {/* Background Line */}
              <div className="absolute top-4 left-6 right-6 h-1 bg-gray-200 rounded-full" />
              {/* Animated Progress Line */}
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${
                    currentFlowIndex <= 0
                      ? 0
                      : (currentFlowIndex / (FULFILLMENT_FLOW.length - 1)) * 100
                  }%`,
                }}
                transition={{ duration: 0.5 }}
                className="absolute top-4 left-6 h-1 bg-primary rounded-full max-w-[calc(100%-3rem)]"
              />

              {FULFILLMENT_FLOW.map((step, idx) => {
                const completed = idx <= currentFlowIndex;
                const isCurrent = idx === currentFlowIndex;
                return (
                  <div key={step} className="relative z-10 flex flex-col items-center text-center w-24">
                    <motion.div
                      initial={{ scale: 0.85 }}
                      animate={{ scale: isCurrent ? 1.1 : 1 }}
                      className={cn(
                        'h-8 w-8 rounded-full flex items-center justify-center border-2 transition-colors',
                        completed
                          ? 'bg-primary border-primary text-white'
                          : 'bg-white border-gray-300 text-gray-400',
                      )}
                    >
                      {completed ? <Check className="h-4 w-4" /> : <Clock className="h-3.5 w-3.5" />}
                    </motion.div>
                    <span
                      className={cn(
                        'mt-2 text-xs font-medium leading-tight',
                        completed ? 'text-text-primary font-semibold' : 'text-text-secondary',
                      )}
                    >
                      {FULFILLMENT_LABELS[step]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Status History Log */}
        <div className="border-t border-border pt-4">
          <h3 className="text-sm font-semibold text-text-primary mb-3 font-sans">
            Status Update History
          </h3>
          <div className="space-y-3">
            {[...order.statusHistory].reverse().map((entry, idx) => (
              <div key={idx} className="flex items-start gap-3 text-sm">
                <div className="h-2.5 w-2.5 rounded-full bg-primary mt-1.5 shrink-0" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-text-primary">
                      {FULFILLMENT_LABELS[entry.toStatus]}
                    </span>
                    <span className="text-xs text-text-secondary">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>
                  {entry.note && <p className="text-xs text-text-secondary mt-0.5">{entry.note}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Payment, Refund & Delivery Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-border rounded-2xl p-5 space-y-2 text-sm">
          <h3 className="font-bold text-base text-text-primary font-sans mb-2">
            Delivery Address
          </h3>
          <p className="font-semibold">{order.shippingAddress.name}</p>
          <p className="text-text-secondary">
            {order.shippingAddress.houseNumber}, {order.shippingAddress.street},{' '}
            {order.shippingAddress.area}
          </p>
          <p className="text-text-secondary">
            {order.shippingAddress.city}, {order.shippingAddress.state} -{' '}
            {order.shippingAddress.pinCode}
          </p>
          <p className="text-text-secondary">Phone: {order.shippingAddress.phone}</p>
        </div>

        <div className="bg-white border border-border rounded-2xl p-5 space-y-2.5 text-sm">
          <h3 className="font-bold text-base text-text-primary font-sans mb-2">
            Payment &amp; Refund Summary
          </h3>
          <div className="flex justify-between">
            <span className="text-text-secondary">Payment Method</span>
            <span className="font-medium uppercase">
              {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Payment Status</span>
            <Badge
              variant={
                order.paymentStatus === 'paid'
                  ? 'success'
                  : order.paymentStatus === 'refunded'
                    ? 'info'
                    : 'warning'
              }
            >
              {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Refund Status</span>
            <span className="font-medium">
              {REFUND_STATUS_LABELS[order.refundStatus ?? 'none']}
            </span>
          </div>
        </div>
      </div>

      {/* Items & Totals */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6">
        <h3 className="font-bold text-base text-text-primary font-sans mb-4">Purchased Items</h3>
        <div className="divide-y divide-border">
          {order.items.map((item, idx) => (
            <div key={idx} className="py-3 flex items-center gap-4">
              <div className="h-14 w-14 rounded-lg overflow-hidden border border-border shrink-0">
                <ProductVisual image={item.image} name={item.productName} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-text-primary truncate">
                  {item.productName}
                </p>
                <p className="text-xs text-text-secondary">
                  {item.variantName ? `${item.variantName} • ` : ''}Qty: {item.quantity}
                </p>
              </div>
              <span className="font-bold text-sm">
                {formatPrice(item.pricePaise * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-border space-y-1.5 text-sm max-w-sm ml-auto">
          <div className="flex justify-between text-text-secondary">
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotalPaise)}</span>
          </div>
          {order.couponDiscountPaise > 0 && (
            <div className="flex justify-between text-success">
              <span>Discount ({order.couponCode})</span>
              <span>-{formatPrice(order.couponDiscountPaise)}</span>
            </div>
          )}
          <div className="flex justify-between text-text-secondary">
            <span>Shipping</span>
            <span>{order.shippingPaise === 0 ? 'FREE' : formatPrice(order.shippingPaise)}</span>
          </div>
          {(order.codChargePaise ?? 0) > 0 && (
            <div className="flex justify-between text-text-secondary">
              <span>COD Fee</span>
              <span>{formatPrice(order.codChargePaise!)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base text-text-primary pt-2 border-t border-border">
            <span>Total</span>
            <span>{formatPrice(order.totalPaise)}</span>
          </div>
        </div>
      </div>

      {/* Cancel / Return Modal */}
      <Modal
        isOpen={actionModal !== null}
        onClose={() => setActionModal(null)}
        title={actionModal === 'cancel' ? 'Cancel Order' : 'Request Return & Refund'}
      >
        <div className="space-y-4">
          <Textarea
            label="Reason (optional)"
            placeholder="Share a brief reason..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setActionModal(null)}>
              Close
            </Button>
            <Button
              variant={actionModal === 'cancel' ? 'danger' : 'primary'}
              loading={submitting}
              onClick={() => void handleAction()}
            >
              {actionModal === 'cancel' ? 'Confirm Cancellation' : 'Submit Return Request'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
