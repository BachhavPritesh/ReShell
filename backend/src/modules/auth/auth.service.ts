import { env } from '../../config/env';
import { sendPasswordResetEmail, sendVerificationEmail } from '../../config/mailer';
import { ApiError } from '../../utils/ApiError';
import type { RequestMeta } from '../../utils/request';
import {
  accessTokenExpiresInSeconds,
  generateOpaqueToken,
  generateTokenId,
  hashToken,
  refreshTokenExpiryDate,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/token';
import type { UserDocument } from '../users/user.model';
import { User } from '../users/user.model';
import { RefreshToken } from './refresh-token.model';

const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  accessTokenExpiresIn: number;
  refreshTokenExpiresAt: string;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

async function issueTokenPair(user: UserDocument, meta: RequestMeta): Promise<TokenPair> {
  const tokenId = generateTokenId();
  const refreshToken = signRefreshToken(user._id.toString(), tokenId);
  const accessToken = signAccessToken(user._id.toString(), user.role);
  const expiresAt = refreshTokenExpiryDate();

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
    createdByIp: meta.ip,
    userAgent: meta.userAgent.slice(0, 300),
  });

  return {
    accessToken,
    refreshToken,
    tokenType: 'Bearer',
    accessTokenExpiresIn: accessTokenExpiresInSeconds(),
    refreshTokenExpiresAt: expiresAt.toISOString(),
  };
}

async function revokeAllRefreshTokens(userId: string): Promise<void> {
  await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function register(input: RegisterInput, meta: RequestMeta) {
  const existing = await User.findOne({ email: input.email }).select('_id');
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const verificationToken = generateOpaqueToken();

  const user = await User.create({
    name: input.name,
    email: input.email,
    password: input.password,
    phone: input.phone ?? '',
    emailVerificationTokenHash: hashToken(verificationToken),
    emailVerificationExpires: new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS),
  });

  await sendVerificationEmail(user.email, user.name, verificationToken);
  const tokens = await issueTokenPair(user, meta);

  return {
    user: user.toJSON(),
    tokens,
    ...(env.isProduction ? {} : { verificationToken }),
  };
}

export async function login(
  input: { email: string; password: string },
  meta: RequestMeta,
) {
  const user = await User.findOne({ email: input.email }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const passwordMatches = await user.comparePassword(input.password);
  if (!passwordMatches) throw ApiError.unauthorized('Invalid email or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');
  if (user.isSuspended) {
    throw ApiError.forbidden(
      user.suspendedReason
        ? `This account is suspended: ${user.suspendedReason}`
        : 'This account is suspended',
    );
  }

  user.lastSeenAt = new Date();
  await user.save();

  const tokens = await issueTokenPair(user, meta);
  return { user: user.toJSON(), tokens };
}

export async function refresh(
  refreshToken: string,
  meta: RequestMeta,
) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const tokenHash = hashToken(refreshToken);
  const existing = await RefreshToken.findOne({ tokenHash });

  if (!existing) {
    await revokeAllRefreshTokens(payload.sub);
    throw ApiError.unauthorized('Refresh token has been revoked');
  }

  if (existing.revokedAt) {
    // Token reuse: revoke every active session for this user.
    await revokeAllRefreshTokens(String(existing.user));
    throw ApiError.unauthorized('Refresh token reuse detected; please log in again');
  }

  if (existing.expiresAt.getTime() <= Date.now()) {
    throw ApiError.unauthorized('Refresh token has expired');
  }

  const claimed = await RefreshToken.findOneAndUpdate(
    { _id: existing._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!claimed) {
    await revokeAllRefreshTokens(String(existing.user));
    throw ApiError.unauthorized('Refresh token has already been used');
  }

  const user = await User.findById(existing.user);
  if (!user) throw ApiError.unauthorized('User no longer exists');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');
  if (user.isSuspended) throw ApiError.forbidden('This account is suspended');

  const tokens = await issueTokenPair(user, meta);
  await RefreshToken.updateOne(
    { _id: claimed._id },
    { $set: { replacedByTokenHash: hashToken(tokens.refreshToken) } },
  );

  return { user: user.toJSON(), tokens };
}

export async function logout(refreshToken: string): Promise<boolean> {
  const result = await RefreshToken.updateOne(
    { tokenHash: hashToken(refreshToken), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  return result.modifiedCount > 0;
}

export async function logoutAll(userId: string): Promise<number> {
  const result = await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  return result.modifiedCount;
}

export async function verifyEmail(token: string): Promise<void> {
  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) throw ApiError.badRequest('Verification token is invalid or has expired');

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  await user.save();
}

export async function resendVerification(email: string) {
  const user = await User.findOne({ email });
  if (!user || user.isEmailVerified) {
    return { sent: true as const };
  }

  const verificationToken = generateOpaqueToken();
  user.emailVerificationTokenHash = hashToken(verificationToken);
  user.emailVerificationExpires = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);
  await user.save();
  await sendVerificationEmail(user.email, user.name, verificationToken);

  return {
    sent: true as const,
    ...(env.isProduction ? {} : { verificationToken }),
  };
}

export async function forgotPassword(email: string) {
  const user = await User.findOne({ email });
  if (!user) {
    // Never reveal whether an account exists.
    return { sent: true as const };
  }

  const resetToken = generateOpaqueToken();
  user.passwordResetTokenHash = hashToken(resetToken);
  user.passwordResetExpires = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS);
  await user.save();
  await sendPasswordResetEmail(user.email, user.name, resetToken);

  return {
    sent: true as const,
    ...(env.isProduction ? {} : { resetToken }),
  };
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires');

  if (!user) throw ApiError.badRequest('Reset token is invalid or has expired');

  user.password = newPassword;
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  await user.save();
  await revokeAllRefreshTokens(user._id.toString());
}

export async function getCurrentUser(user: UserDocument) {
  return user.toJSON();
}
