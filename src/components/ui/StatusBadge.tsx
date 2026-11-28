import React from 'react';
import type { FulfillmentStatus } from '../../types';
import { FULFILLMENT_LABELS } from '../../utils';
import { Badge, type BadgeProps } from './Badge';

const statusVariants: Record<FulfillmentStatus, BadgeProps['variant']> = {
  placed: 'info',
  confirmed: 'primary',
  packed: 'gold',
  shipped: 'warning',
  out_for_delivery: 'warning',
  delivered: 'success',
  cancelled: 'error',
  return_requested: 'warning',
  returned: 'secondary',
};

export const StatusBadge: React.FC<{ status: FulfillmentStatus }> = ({ status }) => {
  return <Badge variant={statusVariants[status]}>{FULFILLMENT_LABELS[status]}</Badge>;
};
