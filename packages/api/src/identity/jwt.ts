import jwt, { JwtPayload, SigningKeyCallback } from 'jsonwebtoken';
import { queryOne } from '../db/pool.js';

export interface TokenPayload extends JwtPayload {
  tenant_id: string;
  user_id: string;
  email?: string;
  name?: string;
}

interface TenantKeys {
  id: string;
  public_key: string;
  algorithm: 'RS256' | 'ES256';
}

// Cache tenant public keys
const keyCache = new Map<string, { key: TenantKeys; expires: number }>();
const KEY_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function getTenantPublicKey(tenantId: string): Promise<TenantKeys | null> {
  const cached = keyCache.get(tenantId);
  if (cached && cached.expires > Date.now()) {
    return cached.key;
  }

  const tenant = await queryOne<TenantKeys>(
    'SELECT id, public_key, jwt_algorithm as algorithm FROM tenants WHERE id = $1 AND active = true',
    [tenantId]
  );

  if (tenant) {
    keyCache.set(tenantId, { key: tenant, expires: Date.now() + KEY_CACHE_TTL });
  }

  return tenant;
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  // First decode without verification to get tenant_id
  const decoded = jwt.decode(token, { complete: true });

  if (!decoded || typeof decoded.payload === 'string') {
    throw new Error('Invalid token format');
  }

  const payload = decoded.payload as TokenPayload;

  if (!payload.tenant_id) {
    throw new Error('Token missing tenant_id claim');
  }

  const tenantKeys = await getTenantPublicKey(payload.tenant_id);

  if (!tenantKeys) {
    throw new Error('Unknown tenant');
  }

  // Verify with tenant's public key
  return new Promise((resolve, reject) => {
    jwt.verify(
      token,
      tenantKeys.public_key,
      { algorithms: [tenantKeys.algorithm] },
      (err, verified) => {
        if (err) {
          reject(err);
        } else {
          resolve(verified as TokenPayload);
        }
      }
    );
  });
}

// For development/demo: generate tokens with a shared secret
export function generateDevToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
  return jwt.sign(payload, secret, { expiresIn: '15m' });
}

export function verifyDevToken(token: string): TokenPayload {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
  return jwt.verify(token, secret) as TokenPayload;
}
