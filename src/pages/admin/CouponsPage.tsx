import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Badge, Button, ConfirmDialog, DataTable, type DataTableColumn,
  Input, Modal, Select,
} from '../../components/ui';
import { useCategories } from '../../hooks';
import { getAdminCouponService, getAdminProductService } from '../../services';
import type { Coupon, DiscountType } from '../../types';
import { formatDate, formatPrice, paiseToRupees, rupeesToPaise } from '../../utils';

export const CouponsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: () => getAdminCouponService().getAll(),
  });
  const { data: categories = [] } = useCategories();
  const { data: productsRes } = useQuery({
    queryKey: ['admin', 'products', 'all'],
    queryFn: () => getAdminProductService().getAll({ perPage: 100 }),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderRupees, setMinOrderRupees] = useState(299);
  const [maxDiscountRupees, setMaxDiscountRupees] = useState<string>('');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [expiryDate, setExpiryDate] = useState('2027-12-31');
  const [usageLimit, setUsageLimit] = useState(500);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
  };

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setDiscountType('percentage');
    setDiscountValue(10);
    setMinOrderRupees(299);
    setMaxDiscountRupees('');
    setStartDate('2026-01-01');
    setExpiryDate('2027-12-31');
    setUsageLimit(500);
    setSelectedCategoryIds([]);
    setSelectedProductIds([]);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (c: Coupon) => {
    setEditing(c);
    setCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(
      c.discountType === 'fixed' ? paiseToRupees(c.discountValue) : c.discountValue,
    );
    setMinOrderRupees(paiseToRupees(c.minOrderPaise));
    setMaxDiscountRupees(c.maxDiscountPaise ? String(paiseToRupees(c.maxDiscountPaise)) : '');
    setStartDate(c.startDate.slice(0, 10));
    setExpiryDate(c.expiryDate.slice(0, 10));
    setUsageLimit(c.usageLimit);
    setSelectedCategoryIds(c.categoryIds ?? []);
    setSelectedProductIds(c.productIds ?? []);
    setIsActive(c.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return toast.error('Coupon code is required');

    const payload = {
      code: code.trim().toUpperCase(),
      discountType,
      discountValue:
        discountType === 'fixed' ? rupeesToPaise(discountValue) : Number(discountValue),
      minOrderPaise: rupeesToPaise(minOrderRupees),
      maxDiscountPaise: maxDiscountRupees ? rupeesToPaise(Number(maxDiscountRupees)) : undefined,
      startDate: new Date(startDate).toISOString(),
      expiryDate: new Date(`${expiryDate}T23:59:59Z`).toISOString(),
      usageLimit: Number(usageLimit),
      categoryIds: selectedCategoryIds,
      productIds: selectedProductIds,
      isActive,
    };

    try {
      const svc = getAdminCouponService();
      if (editing) {
        await svc.update(editing.id, payload);
        toast.success('Coupon updated');
      } else {
        await svc.create(payload);
        toast.success('Coupon created');
      }
      setModalOpen(false);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const toggleStatus = async (c: Coupon) => {
    await getAdminCouponService().update(c.id, { isActive: !c.isActive });
    toast.success(`Coupon ${c.isActive ? 'disabled' : 'enabled'}`);
    await refresh();
  };

  const columns: DataTableColumn<Coupon>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (c) => <span className="font-mono font-bold text-primary">{c.code}</span>,
    },
    {
      key: 'discount',
      header: 'Discount',
      render: (c) =>
        c.discountType === 'percentage'
          ? `${c.discountValue}%${c.maxDiscountPaise ? ` (max ${formatPrice(c.maxDiscountPaise)})` : ''}`
          : formatPrice(c.discountValue),
    },
    {
      key: 'minOrder',
      header: 'Min Order',
      render: (c) => formatPrice(c.minOrderPaise),
    },
    {
      key: 'usage',
      header: 'Usage',
      render: (c) => `${c.usedCount} / ${c.usageLimit}`,
    },
    {
      key: 'expiry',
      header: 'Expiry',
      render: (c) => formatDate(c.expiryDate),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => (
        <button type="button" onClick={() => void toggleStatus(c)} className="cursor-pointer">
          <Badge variant={c.isActive ? 'success' : 'secondary'}>
            {c.isActive ? 'Active' : 'Disabled'}
          </Badge>
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEdit(c)}
            className="p-1.5 rounded hover:bg-gray-100 text-primary cursor-pointer"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(c)}
            className="p-1.5 rounded hover:bg-red-50 text-error cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const toggleId = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Coupons</h1>
          <p className="text-sm text-text-secondary">
            Create percentage or fixed coupons with product/category restrictions and usage caps.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Create Coupon
        </Button>
      </div>

      <DataTable columns={columns} data={coupons} rowKey={(c) => c.id} loading={isLoading} />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Coupon' : 'Create Coupon'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Coupon Code *"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. HERBAL20"
            />
            <Select
              label="Discount Type"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as DiscountType)}
              options={[
                { value: 'percentage', label: 'Percentage (%)' },
                { value: 'fixed', label: 'Fixed Amount (₹)' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label={discountType === 'percentage' ? 'Discount (%)' : 'Discount Amount (₹)'}
              type="number"
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
            />
            <Input
              label="Min Order Amount (₹)"
              type="number"
              value={minOrderRupees}
              onChange={(e) => setMinOrderRupees(Number(e.target.value))}
            />
            <Input
              label="Max Discount Cap (₹)"
              type="number"
              placeholder="Optional"
              value={maxDiscountRupees}
              onChange={(e) => setMaxDiscountRupees(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              label="Expiry Date"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
            <Input
              label="Usage Limit"
              type="number"
              value={usageLimit}
              onChange={(e) => setUsageLimit(Number(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
            <div>
              <p className="text-xs font-semibold text-text-primary mb-2">
                Category Restrictions (leave unchecked for all)
              </p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto text-xs">
                {categories.map((cat) => (
                  <label key={cat.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCategoryIds.includes(cat.id)}
                      onChange={() =>
                        toggleId(selectedCategoryIds, setSelectedCategoryIds, cat.id)
                      }
                      className="accent-primary"
                    />
                    <span>{cat.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-text-primary mb-2">
                Product Restrictions (leave unchecked for all)
              </p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto text-xs">
                {(productsRes?.data ?? []).map((p) => (
                  <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedProductIds.includes(p.id)}
                      onChange={() =>
                        toggleId(selectedProductIds, setSelectedProductIds, p.id)
                      }
                      className="accent-primary"
                    />
                    <span className="truncate">{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-primary h-4 w-4"
            />
            Coupon Active
          </label>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Coupon' : 'Create Coupon'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await getAdminCouponService().delete(deleteTarget.id);
          toast.success('Coupon deleted');
          setDeleteTarget(null);
          await refresh();
        }}
        title="Delete Coupon"
        message={`Delete coupon "${deleteTarget?.code}"?`}
        confirmText="Delete"
        isDanger
      />
    </div>
  );
};
