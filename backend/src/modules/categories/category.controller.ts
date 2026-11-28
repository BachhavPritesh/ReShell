import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import * as categoryService from './category.service';

export const list = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await categoryService.listCategories();
  return sendSuccess(res, { categories }, 'Categories fetched');
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.getCategory(req.params.id as string);
  return sendSuccess(res, { category }, 'Category fetched');
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.body);
  return sendCreated(res, { category }, 'Category created');
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.updateCategory(req.params.id as string, req.body);
  return sendSuccess(res, { category }, 'Category updated');
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await categoryService.deleteCategory(req.params.id as string);
  return sendSuccess(res, { deleted: true }, 'Category deleted');
});
