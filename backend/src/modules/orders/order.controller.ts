import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import * as orderService from './order.service';

export const create = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.createOrder(req.user!._id.toString(), req.body);
  return sendCreated(res, { order }, 'Buy request sent to seller');
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await orderService.listOrders(
    req.user!._id.toString(),
    req.validatedQuery,
  );
  return sendSuccess(res, { items }, 'Orders fetched', 200, meta);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.getOrderById(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { order }, 'Order fetched');
});

export const accept = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.acceptOrder(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { order }, 'Order accepted');
});

export const reject = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.rejectOrder(
    req.user!._id.toString(),
    req.params.id as string,
    req.body?.reason,
  );
  return sendSuccess(res, { order }, 'Order declined');
});

export const cancel = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.cancelOrder(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { order }, 'Order cancelled');
});
