import React from 'react';
import { env } from '../../config';

export const DevBanner: React.FC = () => {
  if (!env.isDev) return null;
  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-[11px] sm:text-xs py-1 px-3 text-center font-medium">
      Demonstration Mode ({env.dataMode.toUpperCase()}) — Local browser persistence only. Future backend: Laravel + MySQL + Razorpay.
    </div>
  );
};
