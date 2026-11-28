import { delay } from '../../utils';
import type {
  IPaymentService,
  IRazorpayCreateOrderResponse,
  IRazorpayVerifyPayload,
} from '../contracts';
import { MockOrderService } from './mockOrderService';

/**
 * Demonstration-only Payment Service.
 * In production, Laravel creates the Razorpay order from MySQL prices
 * and verifies payment signatures/webhooks before marking an order paid.
 */
export class MockPaymentService implements IPaymentService {
  private orderService = new MockOrderService();

  async createRazorpayOrder(orderId: string): Promise<IRazorpayCreateOrderResponse> {
    await delay(200);
    const order = await this.orderService.getOrderById(orderId);
    if (!order) throw new Error('Order not found for payment initialization.');

    return {
      razorpayOrderId: order.razorpayOrderId ?? `order_demo_${Date.now()}`,
      amountPaise: order.totalPaise,
      currency: 'INR',
      keyId: 'rzp_demo_key_placeholder',
      orderNumber: order.orderNumber,
    };
  }

  async verifyPayment(data: IRazorpayVerifyPayload) {
    await delay(200);
    const order = await this.orderService.getOrderById(data.orderId);
    if (!order) throw new Error('Order not found for payment verification.');
    return { verified: true, order };
  }
}
