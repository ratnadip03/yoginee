import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Package } from 'lucide-react';
import { EmptyState, Skeleton, StatusBadge } from '../../components/ui';
import { useMyOrders } from '../../hooks';
import { formatDate, formatPrice } from '../../utils';

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: orders = [], isLoading } = useMyOrders();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/account">Account</Link>
        <span>/</span>
        <span>Orders</span>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">My Orders</h1>
          <p className="text-sm text-text-secondary mt-1">
            View your order history and track fulfillment updates.
          </p>
        </div>
        <Link to="/shop" className="text-link">
          Continue shopping
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title="No orders placed yet"
          description="Once you place an order, you can track every fulfillment milestone here."
          actionLabel="Explore Products"
          onAction={() => navigate('/products')}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/account/orders/${order.id}`}
              className="block rounded-xl border border-border bg-white p-4 sm:p-5 hover:border-primary hover:shadow-sm transition-all"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
                <div>
                  <p className="text-sm font-bold text-text-primary">{order.orderNumber}</p>
                  <p className="text-xs text-text-secondary">
                    Placed on {formatDate(order.createdAt)} &bull; {order.items.length} item(s)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={order.fulfillmentStatus} />
                  <span className="text-base font-bold text-primary">
                    {formatPrice(order.totalPaise)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-text-secondary" />
                </div>
              </div>
              <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
                <span className="truncate max-w-lg">
                  {order.items.map((i) => `${i.productName} (×${i.quantity})`).join(', ')}
                </span>
                <span className="uppercase font-medium">
                  {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay'} &bull; Payment:{' '}
                  <strong className="text-text-primary">{order.paymentStatus}</strong>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
