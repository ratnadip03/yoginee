import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Exact visual port of Horizons `apps/web/src/components/shopping-guide.tsx`.
 */
export const InfoPage: React.FC = () => {
  return (
    <main className="page-shell guide">
      <span className="eyebrow">Thoughtful care / Helpful details</span>
      <h1>
        A little <em>guidance.</em>
      </h1>

      <section>
        <h2>Your daily ritual</h2>
        <p>
          Start simply. Choose a haircare essential or a wellness blend, read the product label, and
          follow its directions. Make room for a small moment of care in your day.
        </p>
        <p>
          Our products are inspired by Ayurveda. They are not a substitute for personalised medical
          advice. Patch test topical products and speak to a qualified professional before taking
          wellness products.
        </p>
      </section>

      <section id="shipping">
        <h2>Shipping &amp; returns</h2>
        <p>
          Enter your delivery address at checkout to see available shipping options and charges.
          Your confirmation displays your order details. Delivery estimates are supplied when
          available.
        </p>
        <p>
          For returns or damaged items, use the contact details on your order confirmation. Keep
          your order number, packaging and photographs of any damage. Return eligibility depends on
          product condition and the store&apos;s applicable policy; consumable or opened items may
          not be eligible.
        </p>
      </section>

      <section id="privacy">
        <h2>Privacy &amp; shopping terms</h2>
        <p>
          Your checkout details are used to process payment, fulfil your order and provide order
          support. We do not store card details on this website.
        </p>
        <p>
          The site saves your shopping bag in your browser. Product availability and final charges
          are confirmed at checkout. Descriptions are for general information, not medical diagnosis
          or treatment. Individual results may vary.
        </p>
      </section>

      <Link className="primary-button" to="/shop">
        Explore your ritual &rarr;
      </Link>
    </main>
  );
};
