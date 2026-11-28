import { apiRequest } from './apiClient';

export type ReportTargetType = 'product' | 'user';
export type ReportReason =
  | 'spam'
  | 'fraud'
  | 'inappropriate'
  | 'counterfeit'
  | 'harassment'
  | 'other';

export type CreateReportInput = {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  description?: string;
};

export const reportService = {
  async create(input: CreateReportInput): Promise<void> {
    await apiRequest<{ report: unknown }>('/reports', {
      method: 'POST',
      body: input,
    });
  },
};
