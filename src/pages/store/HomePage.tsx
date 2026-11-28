import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart, Leaf, Sprout } from 'lucide-react';
import { ProductGrid } from '../../components/product';
import {
  AdvertisementSlider,
  BrandStorySection,
  ContactSection,
  CustomerReviewsSection,
} from '../../components/home';
import { useBanners, useProducts } from '../../hooks';

/**
 * Yoginee Healthcare — Exact Horizons Design Architecture
 * Features dynamic Banner 1 (Hero Carousel), Authentic Products Collection,
 * Banner 2 (Mid-Page Promotional Carousel), Principles & Philosophy,
 * Verified Brand Story & Ayurvedic Ingredients, Customer Reviews & Moderated Ratings,
 * and Contact Us Section.
 */
export const HomePage: React.FC = () => {
  const { data: heroBanners = [] } = useBanners('banner_1');
  const { data: promoBanners = [] } = useBanners('banner_2');
  const { data: productsRes, isLoading, isError } = useProducts({ perPage: 8 });

  // Strictly filter out any demonstration placeholder items from public customer display
  const rawProducts = productsRes?.data ?? [];
  const publishedProducts = rawProducts.filter(
    (p) => !p.name.includes('[Demo Placeholder]') && p.status === 'published',
  );

  return (
    <main>
      {/* ── Banner 1: Hero Carousel (home/hero.tsx) ───────── */}
      <AdvertisementSlider banners={heroBanners} variant="hero" />

      {/* ── Collection: Your Everyday Essentials ───────── */}
      <section className="collection" id="collection">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Thoughtfully chosen. Naturally yours.</span>
            <h2>
              Your everyday <em>essentials.</em>
            </h2>
          </div>
          <Link className="text-link" to="/shop">
            Shop the collection <ArrowUpRight size={17} />
          </Link>
        </div>

        {isError ? (
          <p>
            Our collection couldn&apos;t load. <Link to="/shop">Try opening the shop again.</Link>
          </p>
        ) : isLoading || publishedProducts.length > 0 ? (
          <ProductGrid
            products={publishedProducts.slice(0, 4)}
            loading={isLoading}
            skeletonCount={Math.max(1, Math.min(4, publishedProducts.length || 1))}
          />
        ) : (
          <p>Our next collection is on its way. Please visit again soon.</p>
        )}
      </section>

      {/* ── Banner 2: Mid-Page Promotional Carousel ─────── */}
      {promoBanners.length > 0 && (
        <AdvertisementSlider banners={promoBanners} variant="promo" />
      )}

      {/* ── Principles (home/philosophy.tsx) ─────────────── */}
      <section className="principles">
        <div>
          <Leaf strokeWidth={1.2} />
          <span>
            Botanical-first care<small>Inspired by nature&apos;s abundance</small>
          </span>
        </div>
        <div>
          <Sprout strokeWidth={1.2} />
          <span>
            Rooted in Ayurveda<small>Traditional wisdom, daily rituals</small>
          </span>
        </div>
        <div>
          <Heart strokeWidth={1.2} />
          <span>
            Care, without complexity<small>Time for yourself, every day</small>
          </span>
        </div>
      </section>

      {/* ── Philosophy (home/philosophy.tsx) ─────────────── */}
      <section className="philosophy" id="philosophy">
        <span className="vertical-label">02 / OUR PHILOSOPHY</span>
        <div className="philosophy-heading">
          <span className="eyebrow">A slower kind of self-care</span>
          <h2>
            Wellbeing isn&apos;t a destination.
            <br />
            It&apos;s a <em>daily practice.</em>
          </h2>
        </div>
        <div className="philosophy-body">
          <p>
            At YOGINEE, we look to Ayurveda for a simple truth: care begins with connection. To
            nature. To our bodies. To the little rituals that make us feel like ourselves.
          </p>
          <p>
            Our healthcare and haircare collection brings this philosophy into your everyday — one
            thoughtful moment at a time.
          </p>
          <Link className="text-link" to="/info">
            Find your everyday ritual <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>

      {/* ── Verified Brand Story & Ayurvedic Ingredients ── */}
      <BrandStorySection />

      {/* ── Customer Reviews & Ratings System ───────────── */}
      <CustomerReviewsSection />

      {/* ── Direct Contact Section ──────────────────────── */}
      <ContactSection />
    </main>
  );
};
