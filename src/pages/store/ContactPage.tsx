import React from 'react';
import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { useSettings } from '../../hooks';

export const ContactPage: React.FC = () => {
  const { data: settings } = useSettings();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-text-primary">Contact Us</h1>
        <p className="text-sm sm:text-base text-text-secondary">
          Reach out to {settings?.businessName ?? 'Yoginee Healthcare'} for product or order
          inquiries.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-white p-6 space-y-2">
          <Mail className="h-6 w-6 text-primary" />
          <h2 className="font-sans font-semibold text-base">Business Email</h2>
          <a
            href={`mailto:${settings?.businessEmail ?? 'yogineehealthcare@gmail.com'}`}
            className="text-sm text-primary hover:underline block"
          >
            {settings?.businessEmail ?? 'yogineehealthcare@gmail.com'}
          </a>
        </div>

        <div className="rounded-2xl border border-border bg-white p-6 space-y-2">
          <Phone className="h-6 w-6 text-primary" />
          <h2 className="font-sans font-semibold text-base">Customer Care Phone</h2>
          <p className="text-sm text-text-secondary">
            {settings?.businessPhone ?? '+91 98765 43210'}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-6 space-y-2">
          <MapPin className="h-6 w-6 text-primary" />
          <h2 className="font-sans font-semibold text-base">Office Address</h2>
          <p className="text-sm text-text-secondary">{settings?.businessAddress ?? 'India'}</p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-6 space-y-2">
          <Globe className="h-6 w-6 text-primary" />
          <h2 className="font-sans font-semibold text-base">Official Website</h2>
          <p className="text-sm text-text-secondary">https://yogineehealthcare.com</p>
        </div>
      </div>
    </div>
  );
};
