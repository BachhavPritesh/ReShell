import { describe, expect, it } from 'vitest';
import { api, auth, registerUser } from './helpers';

describe('Authentication', () => {
  it('registers a user, returns tokens, and never exposes the password', async () => {
    const response = await api.post('/api/v1/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
      phone: '9876543210',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe('aarav@example.com');
    expect(response.body.data.user.password).toBeUndefined();
    expect(response.body.data.user.emailVerificationTokenHash).toBeUndefined();
    expect(response.body.data.tokens.accessToken).toBeTruthy();
    expect(response.body.data.tokens.refreshToken).toBeTruthy();
    expect(response.body.data.tokens.tokenType).toBe('Bearer');
  });

  it('rejects duplicate registration', async () => {
    const user = await registerUser({ email: 'duplicate@example.com' });

    const response = await api.post('/api/v1/auth/register').send({
      name: 'Another Name',
      email: user.email,
      password: 'Password123',
    });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  it('logs in with valid credentials', async () => {
    const user = await registerUser({ email: 'login@example.com' });

    const response = await api
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password });

    expect(response.status).toBe(200);
    expect(response.body.data.tokens.accessToken).toBeTruthy();
    expect(response.body.data.user.id).toBe(user.user.id);
  });

  it('rejects invalid login credentials', async () => {
    const user = await registerUser({ email: 'wrongpass@example.com' });

    const response = await api
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'WrongPassword123' });

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/invalid email or password/i);
  });

  it('returns the current user with a bearer token and rejects missing tokens', async () => {
    const user = await registerUser({ email: 'me@example.com' });

    const authorized = await api.get('/api/v1/auth/me').set(auth(user.token));
    expect(authorized.status).toBe(200);
    expect(authorized.body.data.user.email).toBe(user.email);

    const unauthorized = await api.get('/api/v1/auth/me');
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.body.success).toBe(false);
  });

  it('validates registration input', async () => {
    const response = await api.post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);
    expect(Array.isArray(response.body.errors)).toBe(true);
    expect(response.body.errors.length).toBeGreaterThan(0);
  });

  it('rotates refresh tokens and rejects reuse', async () => {
    const user = await registerUser({ email: 'refresh@example.com' });

    const refreshed = await api
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: user.refreshToken });

    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.tokens.refreshToken).not.toBe(user.refreshToken);

    const reuse = await api
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: user.refreshToken });

    expect(reuse.status).toBe(401);
  });

  it('logs out and revokes the refresh token', async () => {
    const user = await registerUser({ email: 'logout@example.com' });

    const logout = await api
      .post('/api/v1/auth/logout')
      .send({ refreshToken: user.refreshToken });
    expect(logout.status).toBe(200);

    const refresh = await api
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: user.refreshToken });
    expect(refresh.status).toBe(401);
  });
});
