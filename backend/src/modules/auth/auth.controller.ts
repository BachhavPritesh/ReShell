import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { getRequestMeta } from '../../utils/request';
import * as authService from './auth.service';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.register(req.body, getRequestMeta(req));
  return sendCreated(res, result, 'Account created successfully');
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.login(req.body, getRequestMeta(req));
  return sendSuccess(res, result, 'Logged in successfully');
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.refresh(req.body.refreshToken, getRequestMeta(req));
  return sendSuccess(res, result, 'Token refreshed');
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const revoked = await authService.logout(req.body.refreshToken);
  return sendSuccess(res, { revoked }, 'Logged out successfully');
});

export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  const revokedCount = await authService.logoutAll(req.user!._id.toString());
  return sendSuccess(res, { revokedCount }, 'All sessions revoked');
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getCurrentUser(req.user!);
  return sendSuccess(res, { user }, 'Current user');
});

export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  await authService.verifyEmail(req.body.token);
  return sendSuccess(res, { verified: true }, 'Email verified successfully');
});

export const resendVerification = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.resendVerification(req.body.email);
  return sendSuccess(res, result, 'If the account exists, a verification email has been sent');
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.forgotPassword(req.body.email);
  return sendSuccess(res, result, 'If the account exists, a password reset email has been sent');
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.resetPassword(req.body.token, req.body.password);
  return sendSuccess(res, { reset: true }, 'Password reset successfully');
});
