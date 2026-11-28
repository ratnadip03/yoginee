import React from 'react';
import { Award, CheckCircle, Droplet, Flame, Leaf, Sparkles } from 'lucide-react';
import { useBrandContent } from '../../hooks';

const DEFAULT_INGREDIENTS = [
  {
    name: 'Bhringraj',
    botanical: 'Eclipta Alba',
    role: 'King of Hair (Keshraj)',
    description:
      'Celebrated in classical Ayurveda for revitalizing hair roots, encouraging steady follicle micro-circulation, and maintaining deep natural pigment.',
    icon: Leaf,
  },
  {
    name: 'Til Oil',
    botanical: 'Sesamum Indicum',
    role: 'Deep-Penetrating Base',
    description:
      'Cold-pressed sesame oil serves as the classical carrier, penetrating deeply into scalp lipid layers to supply concentrated omega fatty acids.',
    icon: Droplet,
  },
  {
    name: 'Amla',
    botanical: 'Phyllanthus Emblica',
    role: 'Vitamin C & Tannin Rich',
    description:
      'Strengthens fragile shafts against daily environmental stress, shielding strands from breakage while locking in silky natural shine.',
    icon: Sparkles,
  },
  {
    name: 'Brahmi',
    botanical: 'Bacopa Monnieri',
    role: 'Cooling & Calming Extract',
    description:
      'Provides a soothing cooling sensation across the crown, alleviating scalp heat and setting the foundation for restorative nighttime rituals.',
    icon: Flame,
  },
];

export const BrandStorySection: React.FC = () => {
  const { data: brandContent } = useBrandContent();

  const title = brandContent?.aboutTitle || 'The Art of Everyday Ayurveda';
  const subtitle =
    brandContent?.aboutSubtitle || 'Crafted with purity at Shri Shailam Ayurvedic Pharmacy, Nippani';
  const body =
    brandContent?.aboutBody ||
    'Rooted in classical Ayurvedic principles and formulated under the guidance of Dr. Amol Magadum, Yoginee Healthcare bridges timeless botanical wisdom with modern daily rituals. Our signature Yoginee Bhringa Hair Oil (100 ml) features an innovative 5-prong comb applicator cap designed to deliver nourishing herbal extracts directly to hair follicles without grease or fuss.';

  const ingredients = brandContent?.ingredients?.length
    ? brandContent.ingredients.map((ing, i) => ({
        ...ing,
        icon: DEFAULT_INGREDIENTS[i % DEFAULT_INGREDIENTS.length].icon,
      }))
    : DEFAULT_INGREDIENTS;

  const applicatorHighlights = brandContent?.applicatorHighlights || [
    '5-Prong Comb Cap for root-deep scalp delivery',
    'Lightweight non-sticky daily ritual formulation',
    'Artisanal small-batch compounding in Nippani',
  ];

  return (
    <section className="brand-story-section" id="brand-story">
      <div className="brand-story-grid">
        <div className="brand-story-media">
          <img
            src="/assets/products/yoginee-bhringa-hair-oil-botanical.webp"
            alt="Yoginee Bhringa Hair Oil with fresh botanical herbs and mortar"
            loading="lazy"
          />
          <div className="brand-story-badge">
            <span className="eyebrow" style={{ color: 'var(--gold)' }}>AUTHENTIC AYURVEDA</span>
            <strong>Shri Shailam Pharmacy</strong>
            <small style={{ color: '#c5c0b5', display: 'block', marginTop: '2px' }}>
              Nippani, Karnataka - 591237
            </small>
          </div>
        </div>

        <div className="brand-story-content">
          <span className="eyebrow" style={{ color: '#7f6d57', marginBottom: '14px' }}>
            ORIGIN &amp; CRAFTSMANSHIP
          </span>
          <h2>
            {title.split('. ').map((part, pIdx) => (
              <React.Fragment key={pIdx}>
                {pIdx > 0 && <br />}
                {part}
              </React.Fragment>
            ))}
          </h2>
          <p style={{ fontWeight: 500, color: '#3d3831', marginBottom: '14px' }}>{subtitle}</p>
          <p>{body}</p>

          <div style={{ display: 'grid', gap: '10px', marginTop: '24px' }}>
            {applicatorHighlights.map((hl, hlIdx) => (
              <div key={hlIdx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px' }}>
                <CheckCircle size={18} color="#8c7352" />
                <span>{hl}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: '28px',
              padding: '16px 20px',
              background: '#eae5dc',
              borderLeft: '3px solid var(--gold)',
              fontSize: '14px',
              color: '#554f46',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--ink)', marginBottom: '4px' }}>
              <Award size={16} color="#8c7352" />
              <span>Ayurvedic Proprietary Medicine</span>
            </div>
            Formulated under the supervision of Dr. Amol Magadum. Manufactured strictly in accordance with traditional Ayurvedic texts at Plot No. 111, The Nippani Co-operative Industrial Estate Ltd., Nippani.
          </div>
        </div>
      </div>

      {/* ── Botanical Ingredients Breakdown ── */}
      <div style={{ marginTop: '65px' }}>
        <div style={{ textAlign: 'center', maxWidth: '650px', margin: '0 auto 36px' }}>
          <span className="eyebrow" style={{ color: '#7f6d57', marginBottom: '8px' }}>
            POTENT BOTANICALS
          </span>
          <h3 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(28px, 3vw, 42px)', fontWeight: 400 }}>
            Classical Ayurvedic Herbs in <em>Yoginee Bhringa</em>
          </h3>
          <p style={{ fontSize: '15px', color: '#6e675c', marginTop: '8px' }}>
            Carefully balanced active botanicals infused in pure cold-pressed Til oil for wholesome root-to-tip revitalization.
          </p>
        </div>

        <div className="ingredients-grid">
          {ingredients.map((ing, iIdx) => {
            const IconComponent = ing.icon || Leaf;
            return (
              <div key={iIdx} className="ingredient-card">
                <div className="ingredient-card-icon">
                  <IconComponent size={22} />
                </div>
                <h4>{ing.name}</h4>
                <small>{ing.botanical}</small>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#8c7352', marginBottom: '8px' }}>
                  {ing.role}
                </div>
                <p>{ing.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
