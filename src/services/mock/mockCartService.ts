import type { Cart, CartItem, CartPriceChangeNotice, Product, SiteSettings } from '../../types';
import { delay, generateId, lineTotal } from '../../utils';
import type { ICartService } from '../contracts';
import { MockCouponService } from './mockCouponService';
import { seedProducts, seedSettings } from './seedData';
import { broadcastChange, getStored, removeStored, setStored } from './storage';

const ITEMS_KEY = 'cart_items';
const COUPON_KEY = 'cart_coupon';

const couponService = new MockCouponService();

function getProductAndVariantPrice(product: Product, variantId?: string) {
  const variant = variantId ? product.variants.find((v) => v.id === variantId) : undefined;
  return {
    pricePaise: variant ? variant.pricePaise : product.pricePaise,
    mrpPaise: variant ? variant.mrpPaise : product.mrpPaise,
    stock: variant ? variant.stock : product.stock,
  };
}

async function computeCart(
  items: CartItem[],
  couponCode?: string,
  priceChanges?: CartPriceChangeNotice[],
): Promise<Cart> {
  const settings = getStored<SiteSettings>('settings', seedSettings);
  const subtotalPaise = items.reduce((sum, item) => sum + lineTotal(item.pricePaise, item.quantity), 0);

  let validCouponCode: string | undefined = couponCode;
  let couponDiscountPaise = 0;

  if (couponCode && items.length > 0) {
    const validation = await couponService.validate(couponCode, subtotalPaise, items);
    if (validation.valid) {
      couponDiscountPaise = validation.discount;
    } else {
      validCouponCode = undefined;
      removeStored(COUPON_KEY);
    }
  } else if (items.length === 0) {
    validCouponCode = undefined;
    removeStored(COUPON_KEY);
  }

  const discountedSubtotal = Math.max(0, subtotalPaise - couponDiscountPaise);
  const shippingPaise =
    items.length === 0
      ? 0
      : discountedSubtotal >= settings.freeShippingThresholdPaise
        ? 0
        : settings.shippingChargePaise;

  const totalPaise = discountedSubtotal + shippingPaise;

  return {
    items,
    couponCode: validCouponCode,
    couponDiscountPaise,
    subtotalPaise,
    shippingPaise,
    totalPaise,
    priceChanges,
  };
}

export class MockCartService implements ICartService {
  async getCart(): Promise<Cart> {
    return this.revalidateCart();
  }

  async addItem(productId: string, variantId?: string, quantity = 1): Promise<Cart> {
    await delay(120);
    const products = getStored<Product[]>('products', seedProducts);
    const product = products.find((p) => p.id === productId && p.status === 'published');
    if (!product) throw new Error('Product is not available.');

    const chosenVariantId =
      variantId ?? product.variants.find((v) => v.isDefault)?.id ?? product.variants[0]?.id;
    const { pricePaise, mrpPaise, stock } = getProductAndVariantPrice(product, chosenVariantId);

    if (stock <= 0) throw new Error('This product variant is currently out of stock.');

    const items = getStored<CartItem[]>(ITEMS_KEY, []);
    const existingIdx = items.findIndex(
      (i) => i.productId === productId && i.variantId === chosenVariantId,
    );

    if (existingIdx >= 0) {
      const nextQty = Math.min(stock, items[existingIdx].quantity + quantity);
      items[existingIdx] = {
        ...items[existingIdx],
        quantity: nextQty,
        pricePaise,
        mrpPaise,
      };
    } else {
      items.push({
        id: `ci-${generateId().slice(0, 8)}`,
        productId,
        variantId: chosenVariantId,
        quantity: Math.min(stock, Math.max(1, quantity)),
        pricePaise,
        mrpPaise,
      });
    }

    setStored(ITEMS_KEY, items);
    broadcastChange('cart');
    return computeCart(items, getStored<string | undefined>(COUPON_KEY, undefined));
  }

  async updateQuantity(itemId: string, quantity: number): Promise<Cart> {
    await delay(100);
    let items = getStored<CartItem[]>(ITEMS_KEY, []);
    if (quantity <= 0) {
      items = items.filter((i) => i.id !== itemId);
    } else {
      const products = getStored<Product[]>('products', seedProducts);
      items = items.map((item) => {
        if (item.id !== itemId) return item;
        const prod = products.find((p) => p.id === item.productId);
        const maxStock = prod ? getProductAndVariantPrice(prod, item.variantId).stock : 99;
        return { ...item, quantity: Math.min(Math.max(1, quantity), Math.max(1, maxStock)) };
      });
    }
    setStored(ITEMS_KEY, items);
    broadcastChange('cart');
    return computeCart(items, getStored<string | undefined>(COUPON_KEY, undefined));
  }

  async removeItem(itemId: string): Promise<Cart> {
    await delay(100);
    const items = getStored<CartItem[]>(ITEMS_KEY, []).filter((i) => i.id !== itemId);
    setStored(ITEMS_KEY, items);
    broadcastChange('cart');
    return computeCart(items, getStored<string | undefined>(COUPON_KEY, undefined));
  }

  async applyCoupon(code: string): Promise<Cart> {
    const items = getStored<CartItem[]>(ITEMS_KEY, []);
    const subtotalPaise = items.reduce((sum, item) => sum + lineTotal(item.pricePaise, item.quantity), 0);
    const check = await couponService.validate(code, subtotalPaise, items);
    if (!check.valid) {
      throw new Error(check.message);
    }
    const normalized = code.trim().toUpperCase();
    setStored(COUPON_KEY, normalized);
    broadcastChange('cart');
    return computeCart(items, normalized);
  }

  async removeCoupon(): Promise<Cart> {
    removeStored(COUPON_KEY);
    broadcastChange('cart');
    const items = getStored<CartItem[]>(ITEMS_KEY, []);
    return computeCart(items, undefined);
  }

  async clearCart(): Promise<Cart> {
    removeStored(ITEMS_KEY);
    removeStored(COUPON_KEY);
    broadcastChange('cart');
    return computeCart([], undefined);
  }

  async revalidateCart(): Promise<Cart> {
    const items = getStored<CartItem[]>(ITEMS_KEY, []);
    const products = getStored<Product[]>('products', seedProducts);
    const priceChanges: CartPriceChangeNotice[] = [];

    const validItems: CartItem[] = [];
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId && p.status === 'published');
      if (!product) continue;

      const { pricePaise, mrpPaise, stock } = getProductAndVariantPrice(product, item.variantId);
      if (stock <= 0) continue;

      if (pricePaise !== item.pricePaise) {
        priceChanges.push({
          itemId: item.id,
          productName: product.name,
          oldPricePaise: item.pricePaise,
          newPricePaise: pricePaise,
        });
      }

      validItems.push({
        ...item,
        pricePaise,
        mrpPaise,
        quantity: Math.min(item.quantity, stock),
      });
    }

    setStored(ITEMS_KEY, validItems);
    return computeCart(
      validItems,
      getStored<string | undefined>(COUPON_KEY, undefined),
      priceChanges.length > 0 ? priceChanges : undefined,
    );
  }
}
