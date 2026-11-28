import type { Review, ReviewStatus } from '../../types';
import { delay, generateId } from '../../utils';
import type {
  IAdminReviewService,
  IReviewService,
  ReviewFilters,
  ReviewSubmitData,
  ReviewsResponse,
} from '../contracts';
import { logAdminActivity } from './mockActivityLog';
import { seedReviews } from './seedData';
import { broadcastChange, getStored, setStored } from './storage';

const KEY = 'reviews';

function loadReviews(): Review[] {
  return getStored<Review[]>(KEY, seedReviews);
}

function saveReviews(list: Review[]): void {
  setStored(KEY, list);
  broadcastChange('reviews');
}

export class MockReviewService implements IReviewService {
  async getAll(filters?: ReviewFilters): Promise<ReviewsResponse> {
    await delay(120);
    const all = loadReviews();
    let approved = all.filter((r) => r.status === 'approved');

    if (filters?.productId) {
      approved = approved.filter((r) => r.productId === filters.productId);
    }
    if (filters?.featuredOnly) {
      approved = approved.filter((r) => r.isFeatured);
    }

    const totalReviews = approved.length;
    const averageRating =
      totalReviews > 0
        ? Math.round((approved.reduce((acc, r) => acc + r.rating, 0) / totalReviews) * 10) / 10
        : 4.8;

    const ratingDistribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    approved.forEach((r) => {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      ratingDistribution[star] = (ratingDistribution[star] || 0) + 1;
    });

    approved.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

    const page = filters?.page || 1;
    const perPage = filters?.perPage || 12;
    const start = (page - 1) * perPage;
    const paginated = approved.slice(start, start + perPage);

    return {
      data: paginated,
      stats: {
        averageRating,
        totalReviews,
        ratingDistribution,
      },
      meta: {
        currentPage: page,
        lastPage: Math.ceil(totalReviews / perPage) || 1,
        perPage,
        total: totalReviews,
      },
    };
  }

  async submit(data: ReviewSubmitData): Promise<Review> {
    await delay(200);
    const all = loadReviews();
    const now = new Date().toISOString();

    const review: Review = {
      id: `rev-${generateId().slice(0, 8)}`,
      productId: data.productId || 'prod-1',
      displayName: data.displayName,
      rating: data.rating,
      title: data.title,
      body: data.body,
      status: 'pending',
      isFeatured: false,
      isPinned: false,
      isVerifiedBuyer: true,
      sortOrder: 0,
      media: [],
      createdAt: now,
      updatedAt: now,
    };

    saveReviews([review, ...all]);
    return review;
  }

  async getMyReviews(): Promise<Review[]> {
    await delay(100);
    return loadReviews();
  }
}

export class MockAdminReviewService implements IAdminReviewService {
  async getAll(filters?: ReviewFilters): Promise<{
    data: Review[];
    counts: Record<string, number>;
    meta: { currentPage: number; lastPage: number; perPage: number; total: number };
  }> {
    await delay(120);
    const all = loadReviews();

    const counts = {
      all: all.length,
      pending: all.filter((r) => r.status === 'pending').length,
      approved: all.filter((r) => r.status === 'approved').length,
      rejected: all.filter((r) => r.status === 'rejected').length,
      hidden: all.filter((r) => r.status === 'hidden').length,
    };

    let filtered = all;
    if (filters?.status && filters.status !== ('all' as any)) {
      filtered = filtered.filter((r) => r.status === filters.status);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.displayName.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.body.toLowerCase().includes(q),
      );
    }

    filtered.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

    const page = filters?.page || 1;
    const perPage = filters?.perPage || 20;
    const start = (page - 1) * perPage;
    const paginated = filtered.slice(start, start + perPage);

    return {
      data: paginated,
      counts,
      meta: {
        currentPage: page,
        lastPage: Math.ceil(filtered.length / perPage) || 1,
        perPage,
        total: filtered.length,
      },
    };
  }

  async getById(id: string): Promise<Review | null> {
    await delay(80);
    return loadReviews().find((r) => r.id === id) || null;
  }

  async updateStatus(id: string, status: ReviewStatus, adminNotes?: string): Promise<Review> {
    await delay(180);
    const all = loadReviews();
    const idx = all.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Review not found');

    const updated: Review = {
      ...all[idx],
      status,
      adminNotes: adminNotes ?? all[idx].adminNotes,
      moderatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    all[idx] = updated;
    saveReviews(all);
    logAdminActivity('Review Status Updated', `Review #${id} status changed to ${status}`);
    return updated;
  }

  async update(id: string, data: Partial<Review>): Promise<Review> {
    await delay(180);
    const all = loadReviews();
    const idx = all.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Review not found');

    const updated: Review = {
      ...all[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };

    all[idx] = updated;
    saveReviews(all);
    logAdminActivity('Review Updated', `Review #${id} modified by admin`);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await delay(180);
    const all = loadReviews();
    saveReviews(all.filter((r) => r.id !== id));
    logAdminActivity('Review Deleted', `Review #${id} deleted`);
  }
}
