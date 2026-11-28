import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <main className="page-shell empty-state">
      <span className="eyebrow">404</span>
      <h1>
        Page not <em>found.</em>
      </h1>
      <p>The page you requested could not be found. Return to the storefront to continue.</p>
      <Link className="primary-button" to="/">
        Back to home
      </Link>
    </main>
  );
};
