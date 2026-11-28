import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import * as wishlistService from './wishlist.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await wishlistService.getWishlist(
    req.user!._id.toString(),
    req.validatedQuery,
  );
  return sendSuccess(res, { items }, 'Wishlist fetched', 200, meta);
});

export const add = asyncHandler(async (req: Request, res: Response) => {
  const item = await wishlistService.addToWishlist(
    req.user!._id.toString(),
    req.params.productId as string,
  );
  return sendCreated(res, { item }, 'Added to wishlist');
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await wishlistService.removeFromWishlist(
    req.user!._id.toString(),
    req.params.productId as string,
  );
  return sendSuccess(res, result, 'Removed from wishlist');
});

export const check = asyncHandler(async (req: Request, res: Response) => {
  const result = await wishlistService.isWishlisted(
    req.user!._id.toString(),
    req.params.productId as string,
  );
  return sendSuccess(res, result, 'Wishlist status');
});
