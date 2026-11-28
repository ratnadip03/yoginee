import type { Customer, PaginatedResponse } from '../../types';
import { delay } from '../../utils';
import type { IAdminCustomerService } from '../contracts';
import { seedCustomers } from './seedData';
import { getStored } from './storage';

export class MockCustomerService implements IAdminCustomerService {
  async getAll(
    filters: { search?: string; page?: number; perPage?: number } = {},
  ): Promise<PaginatedResponse<Customer>> {
    await delay(120);
    let list = getStored<Customer[]>('customers', seedCustomers);
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.includes(q),
      );
    }
    const page = filters.page ?? 1;
    const perPage = filters.perPage ?? 20;
    const total = list.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const start = (page - 1) * perPage;
    return {
      data: list.slice(start, start + perPage),
      meta: { currentPage: page, lastPage, perPage, total },
    };
  }

  async getById(id: string): Promise<Customer | null> {
    await delay(100);
    const list = getStored<Customer[]>('customers', seedCustomers);
    return list.find((c) => c.id === id) ?? null;
  }
}
