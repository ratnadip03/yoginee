import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Eye, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { ProductVisual } from '../../components/product';
import {
  Button, FileUpload, Input, Modal, PriceDisplay, Select, Skeleton, Textarea,
} from '../../components/ui';
import { useCategories } from '../../hooks';
import { getAdminProductService } from '../../services';
import type { ProductBadge, ProductStatus, ProductVariant } from '../../types';
import { generateId, paiseToRupees, rupeesToPaise, slugify } from '../../utils';

const schema = z.object({
  name: z.string().min(2, 'Product name is required'),
  slug: z.string().min(2, 'Slug is required'),
  sku: z.string().min(2, 'SKU is required'),
  categoryId: z.string().min(1, 'Select a category'),
  mrpRupees: z.coerce.number().min(1, 'MRP must be greater than 0'),
  priceRupees: z.coerce.number().min(1, 'Selling price must be greater than 0'),
  stock: z.coerce.number().min(0),
  lowStockThreshold: z.coerce.number().min(0),
  shortDescription: z.string().min(5, 'Short description is required'),
  description: z.string().min(10, 'Full description is required'),
  ingredients: z.string().min(2, 'Ingredients list is required'),
  usage: z.string().min(2, 'Usage instructions are required'),
  safetyInfo: z.string().min(2, 'Safety info is required'),
  additionalDetails: z.string().optional(),
  badge: z.enum(['', 'new', 'bestseller', 'limited', 'sale']),
  status: z.enum(['published', 'draft', 'archived']),
  isFeatured: z.boolean(),
  isBestSeller: z.boolean(),
});

type ProductFormValues = z.infer<typeof schema>;

export const ProductFormPage: React.FC = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: categories = [] } = useCategories();
  const [images, setImages] = useState<string[]>([]);
  const [videoUrls, setVideoUrls] = useState<string[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(Boolean(id));

  const form = useForm<ProductFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      name: '',
      slug: '',
      sku: '',
      categoryId: 'cat-1',
      mrpRupees: 499,
      priceRupees: 399,
      stock: 50,
      lowStockThreshold: 10,
      shortDescription: '',
      description: '',
      ingredients: '',
      usage: '',
      safetyInfo: '',
      additionalDetails: '',
      badge: '',
      status: 'published',
      isFeatured: false,
      isBestSeller: false,
    },
  });

  const watchedValues = form.watch();

  useEffect(() => {
    if (!id) return;
    setFetching(true);
    void getAdminProductService()
      .getById(id)
      .then((p) => {
        if (!p) return;
        form.reset({
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          categoryId: p.categoryId,
          mrpRupees: paiseToRupees(p.mrpPaise),
          priceRupees: paiseToRupees(p.pricePaise),
          stock: p.stock,
          lowStockThreshold: p.lowStockThreshold,
          shortDescription: p.shortDescription,
          description: p.description,
          ingredients: p.ingredients,
          usage: p.usage,
          safetyInfo: p.safetyInfo,
          additionalDetails: p.additionalDetails ?? '',
          badge: p.badge,
          status: p.status,
          isFeatured: p.isFeatured,
          isBestSeller: p.isBestSeller,
        });
        setImages(p.images);
        setVideoUrls(p.videoUrl ? [p.videoUrl] : []);
        setVariants(p.variants);
      })
      .finally(() => setFetching(false));
  }, [id, form]);

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `v-${generateId().slice(0, 6)}`,
        name: '100 ml',
        sku: `${watchedValues.sku || 'YH'}-V${prev.length + 1}`,
        mrpPaise: rupeesToPaise(watchedValues.mrpRupees || 499),
        pricePaise: rupeesToPaise(watchedValues.priceRupees || 399),
        stock: 25,
        isDefault: prev.length === 0,
      },
    ]);
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const onSubmit = async (vals: ProductFormValues) => {
    setLoading(true);
    try {
      const payload = {
        name: vals.name,
        slug: vals.slug,
        sku: vals.sku,
        categoryId: vals.categoryId,
        mrpPaise: rupeesToPaise(vals.mrpRupees),
        pricePaise: rupeesToPaise(vals.priceRupees),
        stock: variants.length > 0 ? variants.reduce((s, v) => s + v.stock, 0) : vals.stock,
        lowStockThreshold: vals.lowStockThreshold,
        shortDescription: vals.shortDescription,
        description: vals.description,
        ingredients: vals.ingredients,
        usage: vals.usage,
        safetyInfo: vals.safetyInfo,
        additionalDetails: vals.additionalDetails,
        badge: vals.badge as ProductBadge,
        status: vals.status as ProductStatus,
        isFeatured: vals.isFeatured,
        isBestSeller: vals.isBestSeller,
        images,
        videoUrl: videoUrls[0] || undefined,
        variants,
      };

      const svc = getAdminProductService();
      if (isEdit && id) {
        await svc.update(id, payload);
        toast.success('Product updated');
      } else {
        await svc.create(payload);
        toast.success('Product created');
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      navigate('/admin/products');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin/products')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold text-text-primary">
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h1>
        </div>
        <Button variant="outline" leftIcon={<Eye className="h-4 w-4" />} onClick={() => setPreviewOpen(true)}>
          Preview Card
        </Button>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white border border-border rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold font-sans">Basic Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Product Name *"
              {...form.register('name', {
                onChange: (e) => {
                  if (!isEdit) form.setValue('slug', slugify(e.target.value));
                },
              })}
              error={form.formState.errors.name?.message}
            />
            <Input label="URL Slug *" {...form.register('slug')} error={form.formState.errors.slug?.message} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="SKU *" {...form.register('sku')} error={form.formState.errors.sku?.message} />
            <Select
              label="Category *"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              {...form.register('categoryId')}
              error={form.formState.errors.categoryId?.message}
            />
            <Select
              label="Visibility Status"
              options={[
                { value: 'published', label: 'Published (Live)' },
                { value: 'draft', label: 'Draft (Hidden)' },
                { value: 'archived', label: 'Archived' },
              ]}
              {...form.register('status')}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Input
              label="Original MRP (₹) *"
              type="number"
              {...form.register('mrpRupees', {
                onChange: (e) => {
                  const mrp = rupeesToPaise(Number(e.target.value) || 0);
                  setVariants((prev) => (prev.length === 1 ? [{ ...prev[0], mrpPaise: mrp }] : prev));
                },
              })}
              error={form.formState.errors.mrpRupees?.message}
            />
            <Input
              label="Selling Price (₹) *"
              type="number"
              {...form.register('priceRupees', {
                onChange: (e) => {
                  const price = rupeesToPaise(Number(e.target.value) || 0);
                  setVariants((prev) =>
                    prev.length === 1 ? [{ ...prev[0], pricePaise: price }] : prev,
                  );
                },
              })}
              error={form.formState.errors.priceRupees?.message}
            />
            <Input
              label="Base Stock"
              type="number"
              {...form.register('stock', {
                onChange: (e) => {
                  const stockVal = Math.max(0, Number(e.target.value) || 0);
                  setVariants((prev) =>
                    prev.length === 1 ? [{ ...prev[0], stock: stockVal }] : prev,
                  );
                },
              })}
            />
            <Input label="Low Stock Alert" type="number" {...form.register('lowStockThreshold')} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <Select
              label="Product Badge"
              options={[
                { value: '', label: 'None' },
                { value: 'bestseller', label: 'Best Seller' },
                { value: 'new', label: 'New' },
                { value: 'sale', label: 'Offer / Sale' },
                { value: 'limited', label: 'Limited' },
              ]}
              {...form.register('badge')}
            />
            <label className="flex items-center gap-2.5 pt-6 text-sm font-medium cursor-pointer">
              <input type="checkbox" {...form.register('isFeatured')} className="accent-primary h-4 w-4" />
              Featured Product
            </label>
            <label className="flex items-center gap-2.5 pt-6 text-sm font-medium cursor-pointer">
              <input type="checkbox" {...form.register('isBestSeller')} className="accent-primary h-4 w-4" />
              Best Seller Carousel
            </label>
          </div>
        </div>

        {/* Media Uploads */}
        <div className="bg-white border border-border rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-bold font-sans">Media Gallery</h2>
          <FileUpload
            label="Product Images (Drag & drop, reorder, or pick primary)"
            accept="image/*"
            multiple
            urls={images}
            onChange={setImages}
          />
          <FileUpload
            label="Promotional Product Video (Optional)"
            accept="video/*"
            multiple={false}
            maxFiles={1}
            isVideo
            urls={videoUrls}
            onChange={setVideoUrls}
          />
        </div>

        {/* Variants */}
        <div className="bg-white border border-border rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-sans">Pack Sizes / Variants</h2>
              <p className="text-xs text-text-secondary">
                Optional pack sizes with independent pricing and stock.
              </p>
            </div>
            <Button size="sm" variant="outline" leftIcon={<Plus className="h-4 w-4" />} onClick={addVariant}>
              Add Variant
            </Button>
          </div>

          {variants.map((v, idx) => (
            <div
              key={v.id}
              className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 p-3 rounded-lg border border-border bg-gray-50 items-end"
            >
              <Input
                label="Size/Name"
                value={v.name}
                onChange={(e) => updateVariant(idx, { name: e.target.value })}
              />
              <Input
                label="SKU"
                value={v.sku}
                onChange={(e) => updateVariant(idx, { sku: e.target.value })}
              />
              <Input
                label="MRP (₹)"
                type="number"
                value={paiseToRupees(v.mrpPaise)}
                onChange={(e) => updateVariant(idx, { mrpPaise: rupeesToPaise(Number(e.target.value)) })}
              />
              <Input
                label="Price (₹)"
                type="number"
                value={paiseToRupees(v.pricePaise)}
                onChange={(e) =>
                  updateVariant(idx, { pricePaise: rupeesToPaise(Number(e.target.value)) })
                }
              />
              <Input
                label="Stock"
                type="number"
                value={v.stock}
                onChange={(e) => updateVariant(idx, { stock: Number(e.target.value) })}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Trash2 className="h-4 w-4 text-error" />
              </Button>
            </div>
          ))}
        </div>

        {/* Descriptions */}
        <div className="bg-white border border-border rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold font-sans">Descriptions &amp; Formulation Info</h2>
          <Input
            label="Short Description *"
            {...form.register('shortDescription')}
            error={form.formState.errors.shortDescription?.message}
          />
          <Textarea
            label="Full Description *"
            {...form.register('description')}
            error={form.formState.errors.description?.message}
          />
          <Textarea
            label="Ingredients *"
            rows={3}
            {...form.register('ingredients')}
            error={form.formState.errors.ingredients?.message}
          />
          <Textarea
            label="Usage Instructions *"
            rows={3}
            {...form.register('usage')}
            error={form.formState.errors.usage?.message}
          />
          <Textarea
            label="Safety Information *"
            rows={2}
            {...form.register('safetyInfo')}
            error={form.formState.errors.safetyInfo?.message}
          />
          <Input label="Additional Details (Optional)" {...form.register('additionalDetails')} />
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" onClick={() => navigate('/admin/products')}>
            Cancel
          </Button>
          <Button type="submit" size="lg" loading={loading}>
            {isEdit ? 'Save Product Changes' : 'Create Product'}
          </Button>
        </div>
      </form>

      <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} title="Storefront Card Preview" size="sm">
        <div className="rounded-xl border border-border overflow-hidden bg-white">
          <div className="aspect-square">
            <ProductVisual
              image={images[0]}
              name={watchedValues.name || 'Product Preview'}
              categoryId={watchedValues.categoryId}
            />
          </div>
          <div className="p-4 space-y-2">
            <h3 className="font-semibold text-base">{watchedValues.name || 'Product Name'}</h3>
            <p className="text-xs text-text-secondary">{watchedValues.shortDescription}</p>
            <PriceDisplay
              pricePaise={rupeesToPaise(Number(watchedValues.priceRupees || 0))}
              mrpPaise={rupeesToPaise(Number(watchedValues.mrpRupees || 0))}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
