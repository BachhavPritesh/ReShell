import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import * as productService from './product.service';

function uploadedFiles(req: Request): Express.Multer.File[] {
  return (req.files as Express.Multer.File[] | undefined) ?? [];
}

export const create = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.createProduct(
    req.user!._id.toString(),
    req.body,
    uploadedFiles(req),
  );
  return sendCreated(res, { product }, 'Listing created');
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await productService.listProducts(req.validatedQuery);
  return sendSuccess(res, { items }, 'Listings fetched', 200, meta);
});

export const myListings = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await productService.getMyListings(
    req.user!._id.toString(),
    req.validatedQuery,
  );
  return sendSuccess(res, { items }, 'My listings fetched', 200, meta);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.getProductById(
    req.params.id as string,
    req.user?._id.toString(),
    req.user?.role,
  );
  return sendSuccess(res, { product }, 'Listing fetched');
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.updateProduct(
    req.user!._id.toString(),
    req.params.id as string,
    req.body,
    uploadedFiles(req),
  );
  return sendSuccess(res, { product }, 'Listing updated');
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await productService.deleteProduct(req.user!._id.toString(), req.params.id as string);
  return sendSuccess(res, { deleted: true }, 'Listing deleted');
});

export const markSold = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.markProductSold(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { product }, 'Listing marked as sold');
});

export const hide = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.hideProduct(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { product }, 'Listing hidden');
});

export const unhide = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.unhideProduct(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { product }, 'Listing is active again');
});

export const uploadImages = asyncHandler(async (req: Request, res: Response) => {
  if (uploadedFiles(req).length === 0) {
    throw ApiError.unprocessable('At least one image is required', [
      { field: 'images', message: 'No files uploaded' },
    ]);
  }
  const images = await productService.uploadProductImages(uploadedFiles(req));
  return sendCreated(res, { images }, 'Images uploaded');
});
