/* Tests para api/_lib/ratelimit.js.
 * Sin KV real, el helper degrada graciosamente: checkLimit devuelve siempre
 * { success: true }. Este test verifica esa degradación + el IP parsing.
 */
import { describe, it, expect } from 'vitest';
import { checkLimit, tooManyRequests } from '../api/_lib/ratelimit.js';

function mockReq(headers = {}) {
  return { headers };
}

function mockRes() {
  let _status = 200;
  let _body = null;
  const _headers = {};
  return {
    setHeader(k, v) {
      _headers[k] = v;
    },
    status(s) {
      _status = s;
      return this;
    },
    json(b) {
      _body = b;
      return this;
    },
    get _statusCode() {
      return _status;
    },
    get _body() {
      return _body;
    },
    get _headers() {
      return _headers;
    },
  };
}

describe('checkLimit() sin KV (degradación graciosa)', () => {
  it('devuelve success: true cuando KV no está configurado', async () => {
    const result = await checkLimit(mockReq(), 'ai');
    expect(result.success).toBe(true);
    expect(result.remaining).toBe(Infinity);
  });

  it('mismo comportamiento para tipo crud', async () => {
    const result = await checkLimit(mockReq(), 'crud');
    expect(result.success).toBe(true);
  });

  it('extrae IP de x-forwarded-for (primero de la cadena)', async () => {
    const result = await checkLimit(mockReq({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }), 'ai');
    expect(result.ip).toBe('1.2.3.4');
  });

  it('fallback a x-real-ip cuando x-forwarded-for no está', async () => {
    const result = await checkLimit(mockReq({ 'x-real-ip': '9.10.11.12' }), 'ai');
    expect(result.ip).toBe('9.10.11.12');
  });

  it('fallback a unknown cuando ningún header de IP', async () => {
    const result = await checkLimit(mockReq({}), 'ai');
    expect(result.ip).toBe('unknown');
  });

  it('trimea whitespace de la IP', async () => {
    const result = await checkLimit(mockReq({ 'x-forwarded-for': '  1.2.3.4  , 5.6.7.8' }), 'ai');
    expect(result.ip).toBe('1.2.3.4');
  });
});

describe('tooManyRequests() helper', () => {
  it('responde 429 con body estructurado', () => {
    const res = mockRes();
    const limit = { success: false, remaining: 0, reset: Date.now() + 30000 };
    tooManyRequests(res, limit);
    expect(res._statusCode).toBe(429);
    expect(res._body.error).toBe('rate_limit_exceeded');
    expect(res._body.message).toMatch(/Esper[áa]/i);
    expect(res._body.retryAfter).toBeGreaterThan(0);
  });

  it('setea header Retry-After con segundos enteros', () => {
    const res = mockRes();
    const limit = { success: false, remaining: 0, reset: Date.now() + 45_000 };
    tooManyRequests(res, limit);
    const retry = parseInt(res._headers['Retry-After'], 10);
    expect(retry).toBeGreaterThan(0);
    expect(Number.isInteger(retry)).toBe(true);
  });

  it('setea X-RateLimit-Remaining y X-RateLimit-Reset', () => {
    const res = mockRes();
    const limit = { success: false, remaining: 0, reset: 1234567890 };
    tooManyRequests(res, limit);
    expect(res._headers['X-RateLimit-Remaining']).toBe('0');
    expect(res._headers['X-RateLimit-Reset']).toBe('1234567890');
  });

  it('Retry-After mínimo 1s incluso si reset ya pasó', () => {
    const res = mockRes();
    const limit = { success: false, remaining: 0, reset: Date.now() - 10000 };
    tooManyRequests(res, limit);
    const retry = parseInt(res._headers['Retry-After'], 10);
    expect(retry).toBeGreaterThanOrEqual(1);
  });
});
