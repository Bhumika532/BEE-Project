import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import AppError from '../src/utils/AppError.js';
import { redactSensitive } from '../src/utils/logger.js';
import {
  getCache,
  setCache,
  deleteCache,
  getRedisStatus,
  getDashboardCacheKey,
} from '../src/config/redis.js';
import Contact from '../src/models/Contact.js';

let server;
let baseUrl;

const requestJson = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
};

describe('ContactFlow Backend Unit & API Verification', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('redacts sensitive fields in log metadata', () => {
    const cleaned = redactSensitive({
      userId: '123',
      password: 'secret-password',
      token: 'jwt.token.here',
      nested: { authorization: 'Bearer abc', safe: 'ok' },
    });

    assert.equal(cleaned.userId, '123');
    assert.equal(cleaned.password, '[REDACTED]');
    assert.equal(cleaned.token, '[REDACTED]');
    assert.equal(cleaned.nested.authorization, '[REDACTED]');
    assert.equal(cleaned.nested.safe, 'ok');
  });

  it('constructs operational AppError instances cleanly', () => {
    const err = new AppError('Contact not found', 404);
    assert.equal(err.statusCode, 404);
    assert.equal(err.status, 'fail');
    assert.equal(err.isOperational, true);
    assert.equal(err.message, 'Contact not found');
  });

  it('handles Redis cache gracefully when REDIS_URL is unconfigured', async () => {
    delete process.env.REDIS_URL;
    assert.equal(getRedisStatus(), 'disabled');
    assert.equal(getDashboardCacheKey('user42'), 'dashboard:stats:user42');
    assert.equal(await getCache('dashboard:stats:user42'), null);
    assert.equal(await setCache('dashboard:stats:user42', { ok: true }), false);
    assert.equal(await deleteCache('dashboard:stats:user42'), false);
  });

  it('enforces Contact schema validation and computes fullName virtual', () => {
    const validContact = new Contact({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@analyticalengine.org',
      phone: '9876543210',
      category: 'Client',
      address: { city: 'London', country: 'UK' },
      tags: ['VIP', 'VIP', ' Founder '],
    });

    assert.equal(validContact.fullName, 'Ada Lovelace');
    assert.equal(validContact.address.city, 'London');
    assert.equal(validContact.validateSync(), undefined);

    const invalidContact = new Contact({
      firstName: 'A',
      email: 'not-an-email',
      phone: '123',
      category: 'InvalidCat',
    });
    const validationErr = invalidContact.validateSync();
    assert.ok(validationErr);
    assert.ok(validationErr.errors.firstName);
    assert.ok(validationErr.errors.email);
    assert.ok(validationErr.errors.phone);
    assert.ok(validationErr.errors.category);
  });

  it('serves health check with database and cache status', async () => {
    const { status, body } = await requestJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.ok(['connected', 'disconnected'].includes(body.database));
    assert.ok(['disabled', 'connected', 'unavailable'].includes(body.cache));
  });

  it('blocks unauthenticated access to protected routes with 401', async () => {
    const contactsRes = await requestJson('/api/contacts');
    const dashboardRes = await requestJson('/api/dashboard/stats');
    const remindersRes = await requestJson('/api/reminders');

    assert.equal(contactsRes.status, 401);
    assert.equal(dashboardRes.status, 401);
    assert.equal(remindersRes.status, 401);
  });

  it('rejects malformed registration payload with 400 validation error', async () => {
    const { status, body } = await requestJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'A', email: 'bad-email', password: '123' }),
    });

    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.ok(Array.isArray(body.errors));
  });

  it('returns structured 404 JSON for unknown routes', async () => {
    const { status, body } = await requestJson('/api/unknown-endpoint');
    assert.equal(status, 404);
    assert.equal(body.success, false);
  });
});
