import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import * as reportService from './report.service';

export const create = asyncHandler(async (req: Request, res: Response) => {
  const report = await reportService.createReport(req.user!._id.toString(), req.body);
  return sendCreated(res, { report }, 'Report submitted');
});

export const myReports = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await reportService.getMyReports(
    req.user!._id.toString(),
    req.validatedQuery,
  );
  return sendSuccess(res, { reports: items }, 'My reports fetched', 200, meta);
});
