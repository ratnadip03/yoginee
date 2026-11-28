import type {
  AdminActivity, Customer, DashboardStats, Order, Product, RevenueDataPoint, TopProduct,
} from '../../types';
import { delay, formatDate } from '../../utils';
import type { IDashboardService } from '../contracts';
import { getActivities } from './mockActivityLog';
import { seedCustomers, seedOrders, seedProducts } from './seedData';
import { getStored } from './storage';

function filterByDateRange(orders: Order[], dateFrom?: string, dateTo?: string): Order[] {
  let res = orders;
  if (dateFrom) {
    const fromMs = new Date(dateFrom).getTime();
    res = res.filter((o) => new Date(o.createdAt).getTime() >= fromMs);
  }
  if (dateTo) {
    const toMs = new Date(dateTo).getTime() + 86400000;
    res = res.filter((o) => new Date(o.createdAt).getTime() <= toMs);
  }
  return res;
}

export class MockDashboardService implements IDashboardService {
  async getStats(dateFrom?: string, dateTo?: string): Promise<DashboardStats> {
    await delay(120);
    const allOrders = getStored<Order[]>('orders', seedOrders);
    const orders = filterByDateRange(allOrders, dateFrom, dateTo);
    const products = getStored<Product[]>('products', seedProducts);
    const customers = getStored<Customer[]>('customers', seedCustomers);

    const nonCancelled = orders.filter((o) => o.fulfillmentStatus !== 'cancelled');
    const totalSales = nonCancelled.reduce((sum, o) => sum + o.totalPaise, 0);
    const totalRevenue = orders
      .filter((o) => o.paymentStatus === 'paid' && o.fulfillmentStatus !== 'cancelled')
      .reduce((sum, o) => sum + o.totalPaise, 0);

    return {
      totalSales,
      totalRevenue,
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.fulfillmentStatus === 'placed').length,
      confirmedOrders: orders.filter((o) => o.fulfillmentStatus === 'confirmed').length,
      packedOrders: orders.filter((o) => o.fulfillmentStatus === 'packed').length,
      shippedOrders: orders.filter(
        (o) => o.fulfillmentStatus === 'shipped' || o.fulfillmentStatus === 'out_for_delivery',
      ).length,
      deliveredOrders: orders.filter((o) => o.fulfillmentStatus === 'delivered').length,
      cancelledOrders: orders.filter((o) => o.fulfillmentStatus === 'cancelled').length,
      totalCustomers: customers.length,
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.status === 'published').length,
      outOfStockProducts: products.filter((p) => p.stock <= 0).length,
      lowStockProducts: products.filter(
        (p) => p.stock > 0 && p.stock <= p.lowStockThreshold,
      ).length,
    };
  }

  async getRevenueChart(dateFrom?: string, dateTo?: string): Promise<RevenueDataPoint[]> {
    await delay(120);
    const allOrders = getStored<Order[]>('orders', seedOrders);
    const orders = filterByDateRange(allOrders, dateFrom, dateTo).filter(
      (o) => o.fulfillmentStatus !== 'cancelled',
    );

    const grouped = new Map<string, { revenue: number; orders: number; ts: number }>();
    for (const order of orders) {
      const label = formatDate(order.createdAt);
      const existing = grouped.get(label) ?? {
        revenue: 0,
        orders: 0,
        ts: new Date(order.createdAt).getTime(),
      };
      existing.revenue += order.totalPaise;
      existing.orders += 1;
      grouped.set(label, existing);
    }

    return Array.from(grouped.entries())
      .sort((a, b) => a[1].ts - b[1].ts)
      .map(([date, v]) => ({
        date,
        revenue: Math.round(v.revenue / 100), // in ₹ for clean Recharts axis display
        orders: v.orders,
      }));
  }

  async getTopProducts(limit = 5): Promise<TopProduct[]> {
    await delay(100);
    const orders = getStored<Order[]>('orders', seedOrders).filter(
      (o) => o.fulfillmentStatus !== 'cancelled',
    );
    const products = getStored<Product[]>('products', seedProducts);

    const map = new Map<string, TopProduct>();
    for (const order of orders) {
      for (const item of order.items) {
        const prod = products.find((p) => p.id === item.productId);
        const existing = map.get(item.productId) ?? {
          productId: item.productId,
          productName: item.productName,
          image: prod?.images[0] ?? item.image ?? '',
          soldCount: 0,
          revenuePaise: 0,
        };
        existing.soldCount += item.quantity;
        existing.revenuePaise += item.pricePaise * item.quantity;
        map.set(item.productId, existing);
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.soldCount - a.soldCount)
      .slice(0, limit);
  }

  async getRecentActivity(limit = 10): Promise<AdminActivity[]> {
    await delay(80);
    return getActivities().slice(0, limit);
  }
}
