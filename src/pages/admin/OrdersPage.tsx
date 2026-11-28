import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Badge, DataTable, type DataTableColumn, Pagination, SearchBar, StatusBadge, Tabs,
} from '../../components/ui';
import { getAdminOrderService } from '../../services';
import type { FulfillmentStatus, Order } from '../../types';
import { formatDate, formatPrice, PAYMENT_STATUS_LABELS } from '../../utils';

export const AdminOrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const [statusTab, setStatusTab] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin', 'orders', { statusTab, search, page }],
    queryFn: () =>
      getAdminOrderService().getAll({
        status: statusTab === 'all' ? undefined : (statusTab as FulfillmentStatus),
        search: search || undefined,
        page,
        perPage: 15,
      }),
  });

  const columns: DataTableColumn<Order>[] = [
    {
      key: 'orderNumber',
      header: 'Order',
      sortable: true,
      sortValue: (o) => o.orderNumber,
      render: (o) => (
        <div>
          <p className="font-semibold text-primary">{o.orderNumber}</p>
          <p className="text-xs text-text-secondary">{formatDate(o.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (o) => (
        <div>
          <p className="font-medium text-text-primary">{o.shippingAddress.name}</p>
          <p className="text-xs text-text-secondary">{o.shippingAddress.phone}</p>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (o) => (
        <span>{o.items.reduce((s, i) => s + i.quantity, 0)} item(s)</span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      sortable: true,
      sortValue: (o) => o.totalPaise,
      render: (o) => <span className="font-bold">{formatPrice(o.totalPaise)}</span>,
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (o) => (
        <div className="space-y-0.5">
          <span className="text-xs uppercase font-medium block">
            {o.paymentMethod === 'cod' ? 'COD' : 'Razorpay'}
          </span>
          <Badge
            size="sm"
            variant={
              o.paymentStatus === 'paid'
                ? 'success'
                : o.paymentStatus === 'refunded'
                  ? 'info'
                  : 'warning'
            }
          >
            {PAYMENT_STATUS_LABELS[o.paymentStatus]}
          </Badge>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Fulfillment',
      render: (o) => <StatusBadge status={o.fulfillmentStatus} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Order Management</h1>
          <p className="text-sm text-text-secondary">
            Manually advance fulfillment stages and verify Cash on Delivery collections.
          </p>
        </div>
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search order # or customer..."
          className="sm:w-72"
        />
      </div>

      <Tabs
        activeTab={statusTab}
        onChange={(id) => {
          setStatusTab(id);
          setPage(1);
        }}
        tabs={[
          { id: 'all', label: 'All' },
          { id: 'placed', label: 'Placed' },
          { id: 'confirmed', label: 'Confirmed' },
          { id: 'packed', label: 'Packed' },
          { id: 'shipped', label: 'Shipped' },
          { id: 'out_for_delivery', label: 'Out for Delivery' },
          { id: 'delivered', label: 'Delivered' },
          { id: 'return_requested', label: 'Returns' },
          { id: 'cancelled', label: 'Cancelled' },
        ]}
      />

      <DataTable
        columns={columns}
        data={res?.data ?? []}
        rowKey={(o) => o.id}
        loading={isLoading}
        onRowClick={(o) => navigate(`/admin/orders/${o.id}`)}
      />

      {res && (
        <Pagination
          currentPage={res.meta.currentPage}
          totalPages={res.meta.lastPage}
          onPageChange={setPage}
        />
      )}
    </div>
  );
};
