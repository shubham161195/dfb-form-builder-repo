'use strict';

import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

export const listApprovalRequestsSchema = z.object({
  query: withPaginationQuery({
    status: z
      .enum(['draft', 'pending', 'approved', 'rejected', 'returned', 'cancelled'])
      .optional(),
    menu_route: z.string().optional(),
  }),
});

export const approvalRequestIdSchema = z.object({
  params: z.object({
    id: z
      .string()
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, { message: 'Invalid approval request ID' }),
  }),
});

export const approveApprovalRequestSchema = approvalRequestIdSchema.extend({
  body: z.object({
    comment: z.string().max(1000).trim().optional(),
  }),
});

export const rejectApprovalRequestSchema = approvalRequestIdSchema.extend({
  body: z.object({
    reason: z.string().max(1000).trim().optional(),
  }),
});

const entityApprovalRequestIdSchema = z.object({
  params: z.object({
    requestId: z
      .string({ error: 'Approval request ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Approval request ID must be a valid number',
      }),
  }),
});

export const approveEntityApprovalSchema = entityApprovalRequestIdSchema.extend({
  body: z.object({
    comment: z.string().max(1000).trim().optional(),
  }),
});

export const rejectEntityApprovalSchema = entityApprovalRequestIdSchema.extend({
  body: z.object({
    reason: z.string().max(1000).trim().optional(),
  }),
});
