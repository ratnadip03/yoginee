import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Edit, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Badge, Button, ConfirmDialog, FileUpload, Input, Modal, Textarea,
} from '../../components/ui';
import { getAdminCategoryService } from '../../services';
import type { Category } from '../../types';
import { slugify } from '../../utils';

export const CategoriesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => getAdminCategoryService().getAllAdmin(),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    await queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setImages([]);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setImages(cat.image ? [cat.image] : []);
    setIsActive(cat.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Category name is required');
    const svc = getAdminCategoryService();
    if (editing) {
      await svc.update(editing.id, {
        name,
        description,
        image: images[0] ?? '/placeholder-category.svg',
        isActive,
      });
      toast.success('Category updated');
    } else {
      await svc.create({
        name,
        slug: slugify(name),
        description,
        image: images[0] ?? '/placeholder-category.svg',
        sortOrder: categories.length + 1,
        isActive,
      });
      toast.success('Category created');
    }
    setModalOpen(false);
    await refresh();
  };

  const move = async (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= categories.length) return;
    const ids = categories.map((c) => c.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, moved);
    await getAdminCategoryService().reorder(ids);
    await refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Categories</h1>
          <p className="text-sm text-text-secondary">
            Manage product categories displayed in storefront navigation and homepage.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Add Category
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat, idx) => (
          <div
            key={cat.id}
            className="rounded-xl border border-border bg-white p-4 flex items-center gap-4 shadow-sm"
          >
            <img
              src={cat.image || '/placeholder-category.svg'}
              alt={cat.name}
              className="h-16 w-16 rounded-lg object-cover border border-border shrink-0 bg-cream"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-base text-text-primary truncate">{cat.name}</h3>
                <Badge variant={cat.isActive ? 'success' : 'secondary'} size="sm">
                  {cat.isActive ? 'Active' : 'Disabled'}
                </Badge>
              </div>
              <p className="text-xs text-text-secondary line-clamp-1 mt-0.5">{cat.description}</p>
              <p className="text-xs text-primary font-medium mt-1">
                {cat.productCount ?? 0} published products
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => void move(idx, -1)}
                disabled={idx === 0}
                className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                aria-label="Move up"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void move(idx, 1)}
                disabled={idx === categories.length - 1}
                className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                aria-label="Move down"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(cat)}
                className="p-1.5 rounded hover:bg-gray-100 text-primary cursor-pointer"
                aria-label="Edit category"
              >
                <Edit className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(cat)}
                className="p-1.5 rounded hover:bg-red-50 text-error cursor-pointer"
                aria-label="Delete category"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Category Name *" value={name} onChange={(e) => setName(e.target.value)} />
          <Textarea
            label="Description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <FileUpload
            label="Category Image"
            multiple={false}
            maxFiles={1}
            urls={images}
            onChange={setImages}
          />
          <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-primary h-4 w-4"
            />
            Visible on Storefront Navigation
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Update Category' : 'Create Category'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await getAdminCategoryService().delete(deleteTarget.id);
          toast.success('Category deleted');
          setDeleteTarget(null);
          await refresh();
        }}
        title="Delete Category"
        message={`Delete category "${deleteTarget?.name}"?`}
        confirmText="Delete"
        isDanger
      />
    </div>
  );
};
