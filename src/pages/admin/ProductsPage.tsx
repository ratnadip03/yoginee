import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { ProductVisual } from '../../components/product';
import {
  Badge, Button, ConfirmDialog, DataTable, type DataTableColumn,
  Pagination, SearchBar, Select,
} from '../../components/ui';
import { useCategories } from '../../hooks';
import { getAdminProductService } from '../../services';
import type { Product } from '../../types';
import { formatPrice } from '../../utils';

export const ProductsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const { data: categories = [] } = useCategories();
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin', 'products', { search, categoryId, statusFilter, page }],
    queryFn: () =>
      getAdminProductService().getAll({
        search: search || undefined,
        categoryId: categoryId || undefined,
        status: (statusFilter as Product['status']) || undefined,
        page,
        perPage: 12,
      }),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  const handleToggleVisibility = async (product: Product) => {
    await getAdminProductService().toggleVisibility(product.id);
    toast.success(
      product.status === 'published' ? 'Product hidden from storefront' : 'Product published',
    );
    await invalidate();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await getAdminProductService().delete(deleteTarget.id);
    toast.success(`Deleted ${deleteTarget.name}`);
    setDeleteTarget(null);
    await invalidate();
  };

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'product',
      header: 'Product',
      sortable: true,
      sortValue: (p) => p.name,
      render: (p) => (
        <div className="flex items-center gap-3 text-left">
          <div className="h-11 w-11 rounded-lg overflow-hidden border border-border shrink-0">
            <ProductVisual image={p.images[0]} name={p.name} categoryId={p.categoryId} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-text-primary truncate max-w-[200px]">{p.name}</p>
            <p className="text-xs text-text-secondary">SKU: {p.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => <span className="text-sm">{categoryMap.get(p.categoryId) ?? '—'}</span>,
    },
    {
      key: 'price',
      header: 'Price / MRP',
      sortable: true,
      sortValue: (p) => p.pricePaise,
      render: (p) => (
        <div>
          <span className="font-semibold text-primary">{formatPrice(p.pricePaise)}</span>
          {p.mrpPaise > p.pricePaise && (
            <span className="text-xs text-text-secondary line-through ml-1.5">
              {formatPrice(p.mrpPaise)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      sortable: true,
      sortValue: (p) => p.stock,
      render: (p) => (
        <Badge
          variant={
            p.stock <= 0 ? 'error' : p.stock <= p.lowStockThreshold ? 'warning' : 'success'
          }
        >
          {p.stock <= 0 ? 'Out of Stock' : `${p.stock} units`}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Visibility',
      render: (p) => (
        <Badge
          variant={
            p.status === 'published' ? 'success' : p.status === 'draft' ? 'warning' : 'secondary'
          }
        >
          {p.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            title={p.status === 'published' ? 'Hide from storefront' : 'Publish to storefront'}
            onClick={(e) => {
              e.stopPropagation();
              void handleToggleVisibility(p);
            }}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-text-secondary cursor-pointer"
          >
            {p.status === 'published' ? (
              <Eye className="h-4 w-4 text-success" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </button>
          <Link
            to={`/admin/products/${p.id}/edit`}
            onClick={(e) => e.stopPropagation()}
            title="Edit product"
            className="p-1.5 rounded-lg hover:bg-gray-100 text-primary"
          >
            <Edit className="h-4 w-4" />
          </Link>
          <button
            type="button"
            title="Delete product"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteTarget(p);
            }}
            className="p-1.5 rounded-lg hover:bg-red-50 text-error cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Products</h1>
          <p className="text-sm text-text-secondary">
            Manage products, variants, pricing, and inventory. Changes sync immediately to the
            storefront.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/admin/products/new')}>
          Add Product
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search by name or SKU..."
        />
        <Select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          placeholder="All Categories"
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
        />
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All Statuses"
          options={[
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Draft (Hidden)' },
            { value: 'archived', label: 'Archived' },
          ]}
        />
      </div>

      <DataTable
        columns={columns}
        data={res?.data ?? []}
        rowKey={(p) => p.id}
        loading={isLoading}
        onRowClick={(p) => navigate(`/admin/products/${p.id}/edit`)}
      />

      {res && (
        <Pagination
          currentPage={res.meta.currentPage}
          totalPages={res.meta.lastPage}
          onPageChange={setPage}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmText="Delete"
        isDanger
      />
    </div>
  );
};
