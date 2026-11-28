import React from 'react';
import { Link } from 'react-router-dom';
import { useSettings } from '../../hooks';

/**
 * Exact visual port of Horizons `apps/web/src/components/site-footer.tsx`.
 */
export const Footer: React.FC = () => {
  const { data: settings } = useSettings();
  const brandTitle = settings?.businessName?.toUpperCase().startsWith('YOGINEE')
    ? 'YOGINEE'
    : (settings?.businessName ?? 'YOGINEE');

  return (
    <footer className="site-footer">
      <div>
        <Link to="/" className="footer-brand">
          {brandTitle}
        </Link>
        <p>
          Ancient wisdom. Everyday wellbeing.
          <br />
          Ayurvedic healthcare &amp; haircare, India.
        </p>
      </div>
      <div>
        <span className="eyebrow">Explore</span>
        <Link to="/shop">The collection</Link>
        <Link to="/#philosophy">Our philosophy</Link>
        <Link to="/info">Care &amp; shopping guide</Link>
      </div>
      <div>
        <span className="eyebrow">Here to help</span>
        <Link to="/info#shipping">Shipping &amp; returns</Link>
        <Link to="/info#privacy">Privacy &amp; terms</Link>
        <Link to="/contact">Contact us</Link>
      </div>
      <div className="footer-bottom">
        © 2026 YOGINEE HEALTHCARE <span>A little ritual. A lasting connection.</span>
      </div>
    </footer>
  );
};
