/* Tests para api/_lib/auth.js · F2.1g del roadmap.
 *
 * Cubre los 4 modos de getAuth + requireAuth:
 *   - disabled  (sin CLERK_SECRET_KEY)
 *   - optional  (con secret, sin header)
 *   - authenticated (con secret + header válido)
 *   - invalid   (con secret + header inválido o token expirado)
 *
 * Estrategia: mock de `@clerk/backend.verifyToken` con vi.mock. Cada test reset
 * el módulo para forzar re-evaluación de `HAS_CLERK` (que se lee al top-level
 * desde process.env). Vitest usa worker isolation así que cambios a process.env
 * persisten en el test pero no contaminan otros archivos test.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Helpers para mockear req/res
function mockReq(headers = {}) {
  return { headers };
}

function mockRes() {
  let _status = 200;
  let _body = null;
  return {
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
  };
}

// Importamos auth.js dinámicamente en cada describe para que respete las env vars
// del entorno actual. Si las cambiamos, re-importamos.
async function loadAuth() {
  vi.resetModules();
  return await import('../api/_lib/auth.js');
}

describe('getAuth() · modo disabled (sin CLERK_SECRET_KEY)', () => {
  beforeEach(() => {
    delete process.env.CLERK_SECRET_KEY;
    delete process.env.CLERK_REQUIRED;
  });

  it('sin header devuelve mode=disabled', async () => {
    const { getAuth } = await loadAuth();
    const result = await getAuth(mockReq());
    expect(result.mode).toBe('disabled');
    expect(result.userId).toBeNull();
    expect(result.orgId).toBeNull();
  });

  it('con header devuelve igual mode=disabled (Clerk inactivo, no se verifica)', async () => {
    const { getAuth } = await loadAuth();
    const result = await getAuth(mockReq({ authorization: 'Bearer fake-token-xyz' }));
    expect(result.mode).toBe('disabled');
    expect(result.userId).toBeNull();
  });

  it('isClerkConfigured() devuelve false', async () => {
    const { isClerkConfigured } = await loadAuth();
    expect(isClerkConfigured()).toBe(false);
  });
});

describe('getAuth() · modo optional (CLERK_SECRET_KEY presente, sin header)', () => {
  beforeEach(() => {
    process.env.CLERK_SECRET_KEY = 'sk_test_fake';
    delete process.env.CLERK_REQUIRED;
  });
  afterEach(() => {
    delete process.env.CLERK_SECRET_KEY;
  });

  it('sin Authorization devuelve mode=optional', async () => {
    const { getAuth } = await loadAuth();
    const result = await getAuth(mockReq());
    expect(result.mode).toBe('optional');
    expect(result.userId).toBeNull();
  });

  it('isClerkConfigured() devuelve true', async () => {
    const { isClerkConfigured } = await loadAuth();
    expect(isClerkConfigured()).toBe(true);
  });
});

describe('getAuth() · modo authenticated (header válido)', () => {
  beforeEach(() => {
    process.env.CLERK_SECRET_KEY = 'sk_test_fake';
    delete process.env.CLERK_REQUIRED;
    // Mock @clerk/backend.verifyToken para que devuelva payload válido sin
    // hacer red. Vitest mockea el módulo en la próxima import().
    vi.doMock('@clerk/backend', () => ({
      verifyToken: vi.fn().mockResolvedValue({
        sub: 'user_abc123',
        org_id: 'org_xyz789',
        sid: 'sess_def456',
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    }));
  });
  afterEach(() => {
    delete process.env.CLERK_SECRET_KEY;
    vi.doUnmock('@clerk/backend');
  });

  it('Bearer token válido extrae userId, orgId, sessionId', async () => {
    const { getAuth } = await loadAuth();
    const result = await getAuth(mockReq({ authorization: 'Bearer eyJhbGc.fake.jwt' }));
    expect(result.mode).toBe('authenticated');
    expect(result.userId).toBe('user_abc123');
    expect(result.orgId).toBe('org_xyz789');
    expect(result.sessionId).toBe('sess_def456');
  });

  it('Authorization con casing diferente (Authorization vs authorization) también funciona', async () => {
    const { getAuth } = await loadAuth();
    const result = await getAuth(mockReq({ Authorization: 'Bearer eyJ.fake' }));
    expect(result.mode).toBe('authenticated');
  });

  it('Bearer con espacios extras se parsea', async () => {
    const { getAuth } = await loadAuth();
    const result = await getAuth(mockReq({ authorization: 'Bearer    eyJ.fake.with.spaces' }));
    expect(result.mode).toBe('authenticated');
  });

  it('header sin "Bearer" prefix se ignora → mode=optional', async () => {
    const { getAuth } = await loadAuth();
    const result = await getAuth(mockReq({ authorization: 'Basic xyz' }));
    expect(result.mode).toBe('optional');
  });
});

describe('getAuth() · modo invalid (token rechazado)', () => {
  beforeEach(() => {
    process.env.CLERK_SECRET_KEY = 'sk_test_fake';
    delete process.env.CLERK_REQUIRED;
    vi.doMock('@clerk/backend', () => ({
      verifyToken: vi.fn().mockRejectedValue(new Error('JWT expired')),
    }));
  });
  afterEach(() => {
    delete process.env.CLERK_SECRET_KEY;
    vi.doUnmock('@clerk/backend');
  });

  it('token expirado devuelve mode=invalid con error', async () => {
    const { getAuth } = await loadAuth();
    const result = await getAuth(mockReq({ authorization: 'Bearer expired.token' }));
    expect(result.mode).toBe('invalid');
    expect(result.userId).toBeNull();
    expect(result.error).toMatch(/expired/i);
  });
});

describe('requireAuth() · gates 401', () => {
  beforeEach(() => {
    process.env.CLERK_SECRET_KEY = 'sk_test_fake';
  });
  afterEach(() => {
    delete process.env.CLERK_SECRET_KEY;
    delete process.env.CLERK_REQUIRED;
    vi.doUnmock('@clerk/backend');
  });

  it('disabled (sin secret) siempre permite', async () => {
    delete process.env.CLERK_SECRET_KEY;
    const { requireAuth } = await loadAuth();
    const res = mockRes();
    const result = await requireAuth(mockReq(), res);
    expect(result).not.toBeNull();
    expect(result.mode).toBe('disabled');
    expect(res._statusCode).toBe(200); // no se tocó
  });

  it('authenticated devuelve auth context, no toca res', async () => {
    vi.doMock('@clerk/backend', () => ({
      verifyToken: vi.fn().mockResolvedValue({ sub: 'user_ok' }),
    }));
    const { requireAuth } = await loadAuth();
    const res = mockRes();
    const result = await requireAuth(mockReq({ authorization: 'Bearer ok.token' }), res);
    expect(result).not.toBeNull();
    expect(result.userId).toBe('user_ok');
  });

  it('invalid responde 401 y devuelve null', async () => {
    vi.doMock('@clerk/backend', () => ({
      verifyToken: vi.fn().mockRejectedValue(new Error('bad token')),
    }));
    const { requireAuth } = await loadAuth();
    const res = mockRes();
    const result = await requireAuth(mockReq({ authorization: 'Bearer bad.token' }), res);
    expect(result).toBeNull();
    expect(res._statusCode).toBe(401);
    expect(res._body.error).toBe('unauthorized');
  });

  it('optional + CLERK_REQUIRED=true responde 401', async () => {
    process.env.CLERK_REQUIRED = 'true';
    const { requireAuth } = await loadAuth();
    const res = mockRes();
    const result = await requireAuth(mockReq(), res);
    expect(result).toBeNull();
    expect(res._statusCode).toBe(401);
    expect(res._body.message).toMatch(/Authorization/);
  });

  it('optional + CLERK_REQUIRED ausente permite (modo gradual)', async () => {
    delete process.env.CLERK_REQUIRED;
    const { requireAuth } = await loadAuth();
    const res = mockRes();
    const result = await requireAuth(mockReq(), res);
    expect(result).not.toBeNull();
    expect(result.mode).toBe('optional');
    expect(res._statusCode).toBe(200);
  });
});

describe('getLegacyOwner()', () => {
  it('extrae X-Niuro-Owner header (lowercase)', async () => {
    const { getLegacyOwner } = await loadAuth();
    expect(getLegacyOwner(mockReq({ 'x-niuro-owner': 'Tomás' }))).toBe('Tomás');
  });

  it('null si no hay header', async () => {
    const { getLegacyOwner } = await loadAuth();
    expect(getLegacyOwner(mockReq())).toBeNull();
  });
});
