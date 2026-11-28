import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import * as adminService from './admin.service';

export const listReports = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await adminService.listReports(req.validatedQuery);
  return sendSuccess(res, { reports: items }, 'Reports fetched', 200, meta);
});

export const updateReport = asyncHandler(async (req: Request, res: Response) => {
  const report = await adminService.updateReport(
    req.user!._id.toString(),
    req.params.id as string,
    req.body,
  );
  return sendSuccess(res, { report }, 'Report updated');
});

export const moderateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await adminService.moderateProduct(
    req.user!._id.toString(),
    req.params.id as string,
    req.body,
  );
  return sendSuccess(res, { product }, 'Listing moderated');
});

export const suspendUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await adminService.setUserSuspension(
    req.user!._id.toString(),
    req.params.id as string,
    req.body,
  );
  return sendSuccess(res, { user }, 'User moderation applied');
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await adminService.listUsers(req.validatedQuery);
  return sendSuccess(res, { users: items }, 'Users fetched', 200, meta);
});

export const stats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await adminService.getStats();
  return sendSuccess(res, { stats }, 'Admin statistics');
});
