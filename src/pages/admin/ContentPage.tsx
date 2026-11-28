import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, FileUpload, Input, Tabs, Textarea } from '../../components/ui';
import { getAdminContentService } from '../../services';
import type { BrandContent, PolicyPage } from '../../types';

export const ContentPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('announcements');

  const svc = getAdminContentService();
  const { data: announcements = [] } = useQuery({
    queryKey: ['admin', 'announcements'],
    queryFn: () => svc.getAllAnnouncements(),
  });
  const { data: sections = [] } = useQuery({
    queryKey: ['content', 'homepageSections'],
    queryFn: () => svc.getHomepageSections(),
  });
  const { data: faqs = [] } = useQuery({
    queryKey: ['admin', 'faqs'],
    queryFn: () => svc.getAllFAQs(),
  });
  const { data: policies = [] } = useQuery({
    queryKey: ['admin', 'policies'],
    queryFn: () => svc.getAllPolicies(),
  });
  const { data: brand } = useQuery({
    queryKey: ['content', 'brand'],
    queryFn: () => svc.getBrandContent(),
  });

  const [newAnn, setNewAnn] = useState('');
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyPage | null>(null);
  const [brandDraft, setBrandDraft] = useState<BrandContent | null>(null);

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin'] });
    await queryClient.invalidateQueries({ queryKey: ['content'] });
  };

  const moveSection = async (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= sections.length) return;
    const ids = sections.map((s) => s.id);
    const [m] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, m);
    await svc.reorderHomepageSections(ids);
    await refreshAll();
  };

  const activeBrand = brandDraft ?? brand;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Homepage &amp; Content CMS</h1>
        <p className="text-sm text-text-secondary">
          Manage announcement bars, homepage section ordering, FAQs, promotional cards, and
          website policies.
        </p>
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'announcements', label: 'Announcement Bar', count: announcements.length },
          { id: 'sections', label: 'Homepage Sections' },
          { id: 'brand', label: 'About & Promo Cards' },
          { id: 'faqs', label: 'FAQs', count: faqs.length },
          { id: 'policies', label: 'Website Policies' },
        ]}
      />

      {tab === 'announcements' && (
        <div className="bg-white border border-border rounded-xl p-5 space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newAnn.trim()) return;
              await svc.createAnnouncement({
                text: newAnn.trim(),
                isActive: true,
                sortOrder: announcements.length + 1,
              });
              setNewAnn('');
              toast.success('Announcement added');
              await refreshAll();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <Input
              value={newAnn}
              onChange={(e) => setNewAnn(e.target.value)}
              placeholder="Add rotating announcement bar message..."
            />
            <Button type="submit" leftIcon={<Plus className="h-4 w-4" />} className="shrink-0">
              Add
            </Button>
          </form>

          <div className="divide-y divide-border">
            {announcements.map((a) => (
              <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                <input
                  type="text"
                  defaultValue={a.text}
                  onBlur={async (e) => {
                    if (e.target.value !== a.text) {
                      await svc.updateAnnouncement(a.id, { text: e.target.value });
                      toast.success('Announcement updated');
                      await refreshAll();
                    }
                  }}
                  className="flex-1 text-sm border border-transparent hover:border-border focus:border-primary rounded px-2 py-1 focus:outline-none"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await svc.updateAnnouncement(a.id, { isActive: !a.isActive });
                      await refreshAll();
                    }}
                    className="p-1.5 rounded hover:bg-gray-100 cursor-pointer"
                    title="Toggle active"
                  >
                    {a.isActive ? (
                      <Eye className="h-4 w-4 text-success" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await svc.deleteAnnouncement(a.id);
                      await refreshAll();
                    }}
                    className="p-1.5 rounded hover:bg-red-50 text-error cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'sections' && (
        <div className="bg-white border border-border rounded-xl p-5 space-y-3">
          <p className="text-xs text-text-secondary">
            Edit section titles, toggle visibility, or reorder how sections appear on the customer
            homepage.
          </p>
          {sections.map((sec, idx) => (
            <div
              key={sec.id}
              className="rounded-xl border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  value={sec.title}
                  onChange={async (e) => {
                    await svc.updateHomepageSection(sec.id, { title: e.target.value });
                    await refreshAll();
                  }}
                />
                <Input
                  value={sec.subtitle ?? ''}
                  placeholder="Optional subtitle"
                  onChange={async (e) => {
                    await svc.updateHomepageSection(sec.id, { subtitle: e.target.value });
                    await refreshAll();
                  }}
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void moveSection(idx, 1)}
                  disabled={idx === sections.length - 1}
                  className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <Button
                  size="sm"
                  variant={sec.isVisible ? 'primary' : 'outline'}
                  onClick={async () => {
                    await svc.updateHomepageSection(sec.id, { isVisible: !sec.isVisible });
                    toast.success(sec.isVisible ? 'Section hidden' : 'Section shown');
                    await refreshAll();
                  }}
                >
                  {sec.isVisible ? 'Visible' : 'Hidden'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'brand' && activeBrand && (
        <div className="bg-white border border-border rounded-xl p-5 space-y-5">
          <h2 className="text-base font-bold font-sans">About Yoginee Healthcare Section</h2>
          <Input
            label="Heading"
            value={activeBrand.aboutTitle}
            onChange={(e) => setBrandDraft({ ...activeBrand, aboutTitle: e.target.value })}
          />
          <Textarea
            label="About Copy (Placeholder awaiting client approval)"
            rows={4}
            value={activeBrand.aboutBody}
            onChange={(e) => setBrandDraft({ ...activeBrand, aboutBody: e.target.value })}
          />

          <div className="border-t border-border pt-4 space-y-4">
            <h3 className="text-sm font-bold font-sans">Homepage Promotional Cards &amp; Videos</h3>
            {(activeBrand.promoCards ?? []).map((card, i) => (
              <div key={card.id} className="p-4 rounded-xl border border-border space-y-3 bg-gray-50">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Card Title"
                    value={card.title}
                    onChange={(e) => {
                      const next = [...(activeBrand.promoCards ?? [])];
                      next[i] = { ...card, title: e.target.value };
                      setBrandDraft({ ...activeBrand, promoCards: next });
                    }}
                  />
                  <Input
                    label="Subtitle"
                    value={card.subtitle}
                    onChange={(e) => {
                      const next = [...(activeBrand.promoCards ?? [])];
                      next[i] = { ...card, subtitle: e.target.value };
                      setBrandDraft({ ...activeBrand, promoCards: next });
                    }}
                  />
                </div>
                <FileUpload
                  label="Promotional Image (Optional)"
                  multiple={false}
                  maxFiles={1}
                  urls={card.image ? [card.image] : []}
                  onChange={(urls) => {
                    const next = [...(activeBrand.promoCards ?? [])];
                    next[i] = { ...card, image: urls[0] ?? '' };
                    setBrandDraft({ ...activeBrand, promoCards: next });
                  }}
                />
                <FileUpload
                  label="Promotional Video (Optional)"
                  accept="video/*"
                  isVideo
                  multiple={false}
                  maxFiles={1}
                  urls={card.videoUrl ? [card.videoUrl] : []}
                  onChange={(urls) => {
                    const next = [...(activeBrand.promoCards ?? [])];
                    next[i] = { ...card, videoUrl: urls[0] ?? undefined };
                    setBrandDraft({ ...activeBrand, promoCards: next });
                  }}
                />
              </div>
            ))}
          </div>

          <Button
            onClick={async () => {
              await svc.updateBrandContent(activeBrand);
              toast.success('Brand & promotional content saved');
              await refreshAll();
            }}
          >
            Save Brand &amp; Promo Content
          </Button>
        </div>
      )}

      {tab === 'faqs' && (
        <div className="bg-white border border-border rounded-xl p-5 space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newFaqQ.trim() || !newFaqA.trim()) return;
              await svc.createFAQ({
                question: newFaqQ.trim(),
                answer: newFaqA.trim(),
                sortOrder: faqs.length + 1,
                isActive: true,
              });
              setNewFaqQ('');
              setNewFaqA('');
              toast.success('FAQ added');
              await refreshAll();
            }}
            className="space-y-3 p-4 rounded-xl bg-cream/40 border border-border"
          >
            <Input
              label="New Question"
              value={newFaqQ}
              onChange={(e) => setNewFaqQ(e.target.value)}
            />
            <Textarea
              label="Answer"
              rows={2}
              value={newFaqA}
              onChange={(e) => setNewFaqA(e.target.value)}
            />
            <Button type="submit" size="sm" leftIcon={<Plus className="h-4 w-4" />}>
              Add FAQ
            </Button>
          </form>

          <div className="space-y-3">
            {faqs.map((f) => (
              <div key={f.id} className="rounded-xl border border-border p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-sm">{f.question}</p>
                  <button
                    type="button"
                    onClick={async () => {
                      await svc.deleteFAQ(f.id);
                      await refreshAll();
                    }}
                    className="p-1 text-error hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-text-secondary">{f.answer}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'policies' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4 space-y-2">
            {policies.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPolicy(p)}
                className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium cursor-pointer ${
                  (selectedPolicy?.slug ?? policies[0]?.slug) === p.slug
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-white hover:bg-cream'
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>

          <div className="md:col-span-8 bg-white border border-border rounded-xl p-5 space-y-4">
            {(() => {
              const current = selectedPolicy ?? policies[0];
              if (!current) return null;
              return (
                <>
                  <h2 className="text-lg font-bold font-sans">{current.title}</h2>
                  <Textarea
                    rows={10}
                    value={current.content}
                    onChange={(e) =>
                      setSelectedPolicy({ ...current, content: e.target.value })
                    }
                  />
                  <Button
                    onClick={async () => {
                      await svc.updatePolicy(current.slug, { content: current.content });
                      toast.success(`${current.title} updated`);
                      await refreshAll();
                    }}
                  >
                    Save Policy
                  </Button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
