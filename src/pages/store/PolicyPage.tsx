import React from 'react';
import { useParams } from 'react-router-dom';
import { EmptyState, Skeleton } from '../../components/ui';
import { usePolicy } from '../../hooks';
import { formatDate } from '../../utils';

export const PolicyPage: React.FC = () => {
  const { slug = '' } = useParams();
  const { data: policy, isLoading } = usePolicy(slug);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!policy) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState title="Policy page not found" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <h1 className="text-2xl sm:text-4xl font-bold text-text-primary">{policy.title}</h1>
      <p className="text-xs text-text-secondary mt-2 mb-6">
        Last updated: {formatDate(policy.updatedAt)}
      </p>
      <div className="bg-white border border-border rounded-2xl p-6 sm:p-8 text-sm sm:text-base text-text-secondary leading-relaxed whitespace-pre-line">
        {policy.content}
      </div>
    </div>
  );
};
