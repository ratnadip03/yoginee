import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  DataTable, type DataTableColumn, Modal, Pagination, SearchBar,
} from '../../components/ui';
import { getAdminCustomerService } from '../../services';
import type { Customer } from '../../types';
import { formatDate } from '../../utils';

export const CustomersPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Customer | null>(null);

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin', 'customers', search, page],
    queryFn: () => getAdminCustomerService().getAll({ search: search || undefined, page }),
  });

  const columns: DataTableColumn<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      sortable: true,
      sortValue: (c) => c.name,
      render: (c) => <span className="font-semibold text-text-primary">{c.name}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (c) => <span className="text-text-secondary">{c.email}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (c) => <span>{c.phone}</span>,
    },
    {
      key: 'addresses',
      header: 'Saved Addresses',
      render: (c) => <span>{c.addresses.length}</span>,
    },
    {
      key: 'joined',
      header: 'Registered',
      render: (c) => <span className="text-xs text-text-secondary">{formatDate(c.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Customers</h1>
          <p className="text-sm text-text-secondary">View registered demonstration accounts.</p>
        </div>
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search name, email, or phone..."
          className="sm:w-72"
        />
      </div>

      <DataTable
        columns={columns}
        data={res?.data ?? []}
        rowKey={(c) => c.id}
        loading={isLoading}
        onRowClick={setSelected}
      />

      {res && (
        <Pagination
          currentPage={res.meta.currentPage}
          totalPages={res.meta.lastPage}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? 'Customer Details'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-text-secondary">Email: {selected.email}</p>
              <p className="text-text-secondary">Phone: {selected.phone}</p>
            </div>
            <div className="border-t border-border pt-3 space-y-2">
              <p className="font-semibold">Addresses ({selected.addresses.length})</p>
              {selected.addresses.map((a, i) => (
                <div key={i} className="p-3 rounded-lg bg-gray-50 border border-border text-xs">
                  {a.houseNumber}, {a.street}, {a.area}, {a.city}, {a.state} - {a.pinCode}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
