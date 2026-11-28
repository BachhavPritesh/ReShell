import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import * as userService from './user.service';

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getMe(req.user!);
  return sendSuccess(res, { user }, 'Current user');
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.updateProfile(req.user!._id.toString(), req.body);
  return sendSuccess(res, { user }, 'Profile updated');
});

export const uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw ApiError.unprocessable('An avatar image is required');
  const user = await userService.updateAvatar(req.user!._id.toString(), req.file);
  return sendSuccess(res, { user }, 'Avatar updated');
});

export const getPublicProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getPublicProfile(req.params.id as string);
  return sendSuccess(res, { user }, 'User profile');
});

export const getSellerProducts = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await userService.getSellerListings(
    req.params.id as string,
    req.validatedQuery,
  );
  return sendSuccess(res, { items }, 'Seller listings', 200, meta);
});

export const deactivateMe = asyncHandler(async (req: Request, res: Response) => {
  await userService.deactivateAccount(req.user!._id.toString());
  return sendSuccess(res, { deactivated: true }, 'Account deactivated');
});
