// Canonical JSON: keys sorted at every level, no whitespace. Two packages with the same
// content always produce the same bytes, so their hash and signature stay stable.

export function canonicalize(value) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('canonical JSON cannot hold NaN or Infinity');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  const keys = Object.keys(value).filter(k => value[k] !== undefined).sort();
  return `{${keys.map(k => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(',')}}`;
}

export const utf8 = s => new TextEncoder().encode(s);

const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');

// SHA-256 through WebCrypto (browsers, Node 20+). Node 16 callers pass their own function.
export async function sha256Hex(bytes) {
  const subtle = globalThis.crypto && globalThis.crypto.subtle;
  if (!subtle) throw new Error('no WebCrypto here: pass a sha256 function');
  return hex(await subtle.digest('SHA-256', bytes));
}

export async function digestOf(manifest, sha256 = sha256Hex) {
  return `sha256:${await sha256(utf8(canonicalize(manifest)))}`;
}
