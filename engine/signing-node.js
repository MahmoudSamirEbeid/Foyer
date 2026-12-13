// Ed25519 signatures for theme packages and the theme index. Node only: the browser runtime
// on webOS 25 (Chromium 120) has no WebCrypto Ed25519, so verification belongs in Foyer's
// on-TV JS service, which runs Node 16. Everything here works on Node 16.
//
// A signature covers a small "statement" (what is signed and its digest), never raw files,
// so a signature for one package or index serial cannot be replayed for another.

import crypto from 'node:crypto';
import { canonicalize } from './canonical.js';

export const SIG_FORMAT = 'foyer-sig/1';
export const INDEX_FORMAT = 'foyer-index/1';

export const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
export const digestJSON = obj => `sha256:${sha256(Buffer.from(canonicalize(obj), 'utf8'))}`;

export function generateKeys() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  return { publicKey: publicKeyId(publicKey), privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
}

// A public key travels as its 32 raw bytes in base64url (the JWK "x" value).
export function publicKeyId(keyObject) {
  const x = keyObject.export({ format: 'jwk' }).x;
  return { keyId: sha256(Buffer.from(x, 'base64url')).slice(0, 16), x };
}

const importPublic = x => crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x }, format: 'jwk' });

export function sign(statement, privateKeyPem) {
  const key = crypto.createPrivateKey(privateKeyPem);
  const { keyId } = publicKeyId(crypto.createPublicKey(key));
  const signature = crypto.sign(null, Buffer.from(canonicalize(statement), 'utf8'), key).toString('base64');
  return { format: SIG_FORMAT, keyId, statement, signature };
}

// Returns the statement when a trusted key signed it, otherwise throws.
export function verify(sig, trustedKeys) {
  if (!sig || sig.format !== SIG_FORMAT) throw new Error('not a foyer-sig/1 signature');
  const key = trustedKeys.find(k => k.keyId === sig.keyId);
  if (!key) throw new Error(`signed by an unknown key (${sig.keyId})`);
  const ok = crypto.verify(null, Buffer.from(canonicalize(sig.statement), 'utf8'), importPublic(key.x), Buffer.from(sig.signature, 'base64'));
  if (!ok) throw new Error('the signature does not match');
  return sig.statement;
}

/* ---------- packages ---------- */

export const signTheme = (manifest, privateKeyPem) =>
  sign({ kind: 'theme', id: manifest.id, version: manifest.version, digest: digestJSON(manifest) }, privateKeyPem);

export function verifyTheme(manifest, sig, trustedKeys) {
  const st = verify(sig, trustedKeys);
  if (st.kind !== 'theme' || st.id !== manifest.id || st.version !== manifest.version) throw new Error('the signature is for a different theme or version');
  if (st.digest !== digestJSON(manifest)) throw new Error('the theme changed after it was signed');
  return st;
}

/* ---------- index ---------- */

// The index lists packages by digest. A serial that only grows defeats rollback, an
// expiry defeats freeze, and digests per package defeat mix-and-match.
export function buildIndex({ serial, issued = new Date(), days = 30, keys, nextKeys = [], packages, revoked = [] }) {
  if (!Number.isInteger(serial) || serial < 1) throw new Error('serial must be a positive integer');
  const expires = new Date(issued.getTime() + days * 86400000);
  return { format: INDEX_FORMAT, serial, issued: issued.toISOString(), expires: expires.toISOString(), keys, nextKeys, packages, revoked };
}

export const signIndex = (index, privateKeyPem) =>
  sign({ kind: 'index', serial: index.serial, digest: digestJSON(index) }, privateKeyPem);

export function verifyIndex(index, sig, { trustedKeys, lastSerial = 0, now = new Date() }) {
  const st = verify(sig, trustedKeys);
  if (st.kind !== 'index' || st.serial !== index.serial) throw new Error('the signature is for a different index');
  if (st.digest !== digestJSON(index)) throw new Error('the index changed after it was signed');
  if (index.format !== INDEX_FORMAT) throw new Error('not a foyer-index/1 file');
  if (index.serial < lastSerial) throw new Error(`index serial ${index.serial} is older than the last one seen (${lastSerial})`);
  if (new Date(index.expires) <= now) throw new Error('the index has expired');
  return index;
}

// Decides whether a package from a verified index may be installed.
export function checkPackage(index, manifest) {
  const entry = index.packages.find(p => p.id === manifest.id && p.version === manifest.version);
  if (!entry) return { allowed: false, reason: 'not in the index' };
  if (entry.digest !== digestJSON(manifest)) return { allowed: false, reason: 'does not match the digest in the index' };
  const block = index.revoked.find(r => r.id === manifest.id && (r.versions === '*' || r.versions.includes(manifest.version)));
  if (block && block.mode === 'hard') return { allowed: false, reason: `revoked: ${block.reason}`, revert: true };
  if (block) return { allowed: true, warning: `soft-blocked: ${block.reason}` };
  return { allowed: true };
}
