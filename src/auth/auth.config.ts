import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const production = process.env.NODE_ENV === 'production';
export const jwtSecret =
  process.env.JWT_SECRET ?? (production ? '' : randomBytes(32).toString('hex'));
export const adminPassword =
  process.env.ADMIN_PASSWORD ?? (production ? '' : 'password123');

if (
  Buffer.byteLength(jwtSecret) < 32 ||
  !adminPassword ||
  (production && adminPassword === 'password123')
) {
  throw new Error(
    'Atur JWT_SECRET minimal 32 byte dan ADMIN_PASSWORD khusus aplikasi.',
  );
}
