import React from 'react';
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { usePublicSettings } from '../../hooks';

const InstagramIcon: React.FC<{ size?: number; className?: string }> = ({ size = 24, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export const ContactSection: React.FC = () => {
  const { data: settings } = usePublicSettings();

  const email = settings?.contactEmail || settings?.businessEmail || 'yogineehealthcare@gmail.com';
  const instagram =
    settings?.instagramUrl ||
    'https://www.instagram.com/yoginee_bhringa_hair_oil?gwpx=ZDNlZDc0MzIxNw==';
  const address =
    settings?.manufacturer ||
    settings?.businessAddress ||
    'Shri Shailam Ayurvedic Pharmacy, Plot No. 111, The Nippani Co-operative Industrial Estate Ltd., Nippani - 591237';

  return (
    <section className="contact-section" id="contact">
      <div className="contact-grid">
        <div className="contact-info-block">
          <span className="eyebrow" style={{ color: 'var(--gold)', marginBottom: '14px' }}>
            CONNECT WITH YOGINEE
          </span>
          <h2>
            Have a question about your <em>Ayurvedic ritual?</em>
          </h2>
          <p>
            Whether you need guidance on using the 5-prong comb applicator cap, details about our compounding pharmacy in Nippani, or assistance with your order, we are here to support your wellness journey.
          </p>

          <div className="contact-cards-row">
            <a href={`mailto:${email}`} className="contact-card-box">
              <Mail size={24} />
              <h4>Email Inquiries</h4>
              <p>{email}</p>
              <span style={{ fontSize: '12px', color: 'var(--gold)', marginTop: '8px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                Write to us <ArrowUpRight size={14} />
              </span>
            </a>

            <a
              href={instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-card-box"
            >
              <InstagramIcon size={24} />
              <h4>Follow on Instagram</h4>
              <p>@yoginee_bhringa_hair_oil</p>
              <span style={{ fontSize: '12px', color: 'var(--gold)', marginTop: '8px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                View community posts <ArrowUpRight size={14} />
              </span>
            </a>
          </div>
        </div>

        <div
          style={{
            background: '#2b2925',
            border: '1px solid #3f3c36',
            padding: '36px',
            borderRadius: '4px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <span className="eyebrow" style={{ color: '#9e927c', marginBottom: '8px' }}>
              PHARMACY &amp; COMPOUNDING HEADQUARTERS
            </span>
            <h3 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '26px', color: 'var(--chalk)', marginBottom: '16px' }}>
              Shri Shailam Ayurvedic Pharmacy
            </h3>

            <div style={{ display: 'grid', gap: '16px', color: '#c4bfb4', fontSize: '15px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <MapPin size={20} color="var(--gold)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{address}</span>
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <Phone size={18} color="var(--gold)" style={{ flexShrink: 0 }} />
                <span>Customer Care &amp; WhatsApp: +91 94220 00000</span>
              </div>
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid #434039',
              paddingTop: '20px',
              marginTop: '30px',
              fontSize: '13px',
              color: '#8e887d',
            }}
          >
            Dispatch schedule: Monday to Saturday, 9:00 AM – 6:00 PM IST. Shipped securely across India via insured courier partners.
          </div>
        </div>
      </div>
    </section>
  );
};
