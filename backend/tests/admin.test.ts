import { describe, expect, it } from 'vitest';
import {
  api,
  auth,
  createAdmin,
  createCategory,
  createProduct,
  registerUser,
} from './helpers';

describe('Reports and admin moderation', () => {
  it('creates a report and prevents duplicate active reports', async () => {
    const seller = await registerUser();
    const reporter = await registerUser();
    const category = await createCategory('Mobiles');
    const product = await createProduct(seller.user.id, category._id.toString());

    const payload = {
      targetType: 'product',
      targetId: product._id.toString(),
      reason: 'counterfeit',
      description: 'Looks like a fake device.',
    };

    const first = await api
      .post('/api/v1/reports')
      .set(auth(reporter.token))
      .send(payload);
    expect(first.status).toBe(201);

    const duplicate = await api
      .post('/api/v1/reports')
      .set(auth(reporter.token))
      .send(payload);
    expect(duplicate.status).toBe(409);
  });

  it('protects admin routes from regular users', async () => {
    const user = await registerUser();

    const response = await api.get('/api/v1/admin/reports').set(auth(user.token));
    expect(response.status).toBe(403);
  });

  it('lets admins review reports and moderate listings', async () => {
    const admin = await createAdmin();
    const seller = await registerUser();
    const reporter = await registerUser();
    const category = await createCategory('Mobiles');
    const product = await createProduct(seller.user.id, category._id.toString());

    await api
      .post('/api/v1/reports')
      .set(auth(reporter.token))
      .send({
        targetType: 'product',
        targetId: product._id.toString(),
        reason: 'fraud',
      });

    const reports = await api.get('/api/v1/admin/reports').set(auth(admin.token));
    expect(reports.status).toBe(200);
    expect(reports.body.data.reports).toHaveLength(1);
    const reportId = reports.body.data.reports[0].id as string;

    const update = await api
      .patch(`/api/v1/admin/reports/${reportId}`)
      .set(auth(admin.token))
      .send({ status: 'resolved', resolutionNote: 'Listing removed.' });
    expect(update.status).toBe(200);
    expect(update.body.data.report.status).toBe('resolved');

    const moderation = await api
      .patch(`/api/v1/admin/products/${product._id}/moderate`)
      .set(auth(admin.token))
      .send({ action: 'hide', reason: 'Counterfeit report confirmed.' });
    expect(moderation.status).toBe(200);
    expect(moderation.body.data.product.status).toBe('hidden');

    const publicView = await api.get(`/api/v1/products/${product._id}`);
    expect(publicView.status).toBe(404);

    const sellerNotifications = await api
      .get('/api/v1/notifications')
      .set(auth(seller.token));
    expect(
      sellerNotifications.body.data.notifications.some(
        (notification: { type: string }) => notification.type === 'moderation',
      ),
    ).toBe(true);
  });

  it('suspends a user and blocks their login', async () => {
    const admin = await createAdmin();
    const user = await registerUser();

    const suspend = await api
      .patch(`/api/v1/admin/users/${user.user.id}/suspend`)
      .set(auth(admin.token))
      .send({ suspend: true, reason: 'Spam behaviour' });

    expect(suspend.status).toBe(200);
    expect(suspend.body.data.user.isSuspended).toBe(true);

    const login = await api
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password });
    expect(login.status).toBe(403);

    const reinstate = await api
      .patch(`/api/v1/admin/users/${user.user.id}/suspend`)
      .set(auth(admin.token))
      .send({ suspend: false });

    expect(reinstate.status).toBe(200);
    expect(reinstate.body.data.user.isSuspended).toBe(false);
  });

  it('returns platform statistics', async () => {
    const admin = await createAdmin();

    const response = await api.get('/api/v1/admin/stats').set(auth(admin.token));
    expect(response.status).toBe(200);
    expect(response.body.data.stats.users.total).toBeGreaterThanOrEqual(1);
  });
});
