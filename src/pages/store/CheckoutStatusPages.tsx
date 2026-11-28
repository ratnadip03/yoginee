import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCartStore } from '../../stores';

export const CheckoutSuccessPage: React.FC = () => {
  const clearCart = useCartStore((s) => s.clearCart);
  useEffect(() => {
    void clearCart();
  }, [clearCart]);

  return (
    <main className="page-shell empty-state">
      <span className="eyebrow">Thank you for choosing YOGINEE</span>
      <h1>
        A new ritual <em>begins.</em>
      </h1>
      <p>Your demonstration order is complete. You can track dispatch updates from your account.</p>
      <Link className="primary-button" to="/shop">
        Back to the collection
      </Link>
    </main>
  );
};

export const CheckoutCancelledPage: React.FC = () => {
  return (
    <main className="page-shell empty-state">
      <h1>
        Take your <em>time.</em>
      </h1>
      <p>Checkout was cancelled. No payment was taken, and your bag is still here.</p>
      <Link className="primary-button" to="/cart">
        Return to your bag
      </Link>
    </main>
  );
};
