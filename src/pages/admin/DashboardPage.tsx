import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  Activity, AlertTriangle, IndianRupee, Package, ShoppingBag, Users,
} from 'lucide-react';
import { ProductVisual } from '../../components/product';
import { Badge, Input, Skeleton, StatusBadge } from '../../components/ui';
import {
  useDashboardStats, useRecentActivity, useRevenueChart, useTopProducts,
} from '../../hooks';
import { getAdminOrderService } from '../../services';
import { formatDateTime, formatPrice } from '../../utils';

export const DashboardPage: React.FC = () => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const { data: stats, isLoading: statsLoading } = useDashboardStats(
    dateFrom || undefined,
    dateTo || undefined,
  );
  const { data: chartData = [] } = useRevenueChart(dateFrom || undefined, dateTo || undefined);
  const { data: topProducts = [] } = useTopProducts(5);
  const { data: activities = [] } = useRecentActivity(8);
  const { data: recentOrdersRes } = useQuery({
    queryKey: ['admin', 'orders', 'recent'],
    queryFn: () => getAdminOrderService().getAll({ page: 1, perPage: 6 }),
  });

  const statCards = stats
    ? [
        { label: 'Total Sales (Orders)', value: formatPrice(stats.totalSales), icon: IndianRupee, tone: 'text-primary bg-primary/10' },
        { label: 'Collected Revenue', value: formatPrice(stats.totalRevenue), icon: IndianRupee, tone: 'text-emerald-700 bg-emerald-50' },
        { label: 'Total Orders', value: String(stats.totalOrders), icon: ShoppingBag, tone: 'text-blue-700 bg-blue-50' },
        { label: 'Total Customers', value: String(stats.totalCustomers), icon: Users, tone: 'text-amber-800 bg-amber-50' },
        { label: 'Active Products', value: `${stats.activeProducts} / ${stats.totalProducts}`, icon: Package, tone: 'text-primary bg-cream' },
        { label: 'Low / Out of Stock', value: `${stats.lowStockProducts} low / ${stats.outOfStockProducts} out`, icon: AlertTriangle, tone: 'text-error bg-red-50' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Dashboard Overview</h1>
          <p className="text-sm text-text-secondary mt-1">
            Live analytics computed directly from the shared demonstration data store.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2.5">
          <div className="w-36">
            <Input
              label="From"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="w-36">
            <Input
              label="To"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Primary KPI Cards */}
      {statsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {statCards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-xl border border-border bg-white p-5 flex items-center justify-between gap-4 shadow-sm"
              >
                <div>
                  <p className="text-xs font-medium text-text-secondary uppercase tracking-wide">
                    {c.label}
                  </p>
                  <p className="text-xl sm:text-2xl font-bold text-text-primary mt-1">{c.value}</p>
                </div>
                <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${c.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Status Breakdown Pills */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Pending (Placed)', val: stats.pendingOrders, variant: 'info' as const },
            { label: 'Confirmed', val: stats.confirmedOrders, variant: 'primary' as const },
            { label: 'Packed', val: stats.packedOrders, variant: 'gold' as const },
            { label: 'Shipped / OFD', val: stats.shippedOrders, variant: 'warning' as const },
            { label: 'Delivered', val: stats.deliveredOrders, variant: 'success' as const },
            { label: 'Cancelled', val: stats.cancelledOrders, variant: 'error' as const },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-border bg-white p-3.5 flex items-center justify-between"
            >
              <span className="text-xs font-medium text-text-secondary">{s.label}</span>
              <Badge variant={s.variant}>{s.val}</Badge>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm min-w-0 overflow-hidden">
          <h2 className="text-base font-bold text-text-primary font-sans mb-4">
            Revenue Trend (₹)
          </h2>
          {chartData.length === 0 ? (
            <p className="text-sm text-text-secondary py-14 text-center">
              No order revenue data in selected date range.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#234D36"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#C89B45' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-white p-5 shadow-sm min-w-0 overflow-hidden">
          <h2 className="text-base font-bold text-text-primary font-sans mb-4">
            Order Volume Trend
          </h2>
          {chartData.length === 0 ? (
            <p className="text-sm text-text-secondary py-14 text-center">
              No orders in selected date range.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="orders" fill="#C89B45" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3-panel grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Products */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-text-primary font-sans">Top-Selling Products</h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-text-secondary">No sales data yet.</p>
          ) : (
            <div className="space-y-3">
              {topProducts.map((tp) => (
                <div key={tp.productId} className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg overflow-hidden border border-border shrink-0">
                    <ProductVisual image={tp.image} name={tp.productName} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-primary truncate">
                      {tp.productName}
                    </p>
                    <p className="text-xs text-text-secondary">{tp.soldCount} units sold</p>
                  </div>
                  <span className="text-sm font-bold text-primary">
                    {formatPrice(tp.revenuePaise)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-text-primary font-sans">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {(recentOrdersRes?.data ?? []).map((o) => (
              <Link
                key={o.id}
                to={`/admin/orders/${o.id}`}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border hover:bg-cream/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary">{o.orderNumber}</p>
                  <p className="text-xs text-text-secondary truncate">{o.shippingAddress.name}</p>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <StatusBadge status={o.fulfillmentStatus} />
                  <p className="text-xs font-bold">{formatPrice(o.totalPaise)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Admin Activity */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-text-primary font-sans flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" /> Recent Admin Activity
          </h2>
          <div className="space-y-3">
            {activities.map((a) => (
              <div key={a.id} className="text-xs border-b border-border last:border-b-0 pb-2.5">
                <p className="font-semibold text-text-primary">{a.action}</p>
                <p className="text-text-secondary mt-0.5">{a.details}</p>
                <p className="text-[11px] text-gray-400 mt-1">{formatDateTime(a.timestamp)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
