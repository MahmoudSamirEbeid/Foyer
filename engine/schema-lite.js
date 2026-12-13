// A small validator for the subset of JSON Schema 2020-12 that Foyer's theme schema uses.
// It has no dependencies, so the same file runs in the browser, in CI and in a webOS
// JS service (Node 16). CI cross-checks it against Ajv to make sure both agree.
//
// Supported: $ref (local "#/$defs/..."), type, const, enum, pattern, minLength, maxLength,
// minimum, maximum, required, properties, unevaluatedProperties: false, items, minItems,
// maxItems, uniqueItems, anyOf. Any other keyword makes compile() throw, so a schema
// change can never be silently ignored.
//
// unevaluatedProperties: false is treated as "no keys beyond properties". That equals the
// 2020-12 meaning for this schema because no object combines it with an applicator.

const ANNOTATIONS = new Set(['$schema', '$id', 'title', 'description', '$defs', '$comment', 'examples', 'default']);
const KEYWORDS = new Set(['$ref', 'type', 'const', 'enum', 'pattern', 'minLength', 'maxLength', 'minimum', 'maximum',
  'required', 'properties', 'unevaluatedProperties', 'items', 'minItems', 'maxItems', 'uniqueItems', 'anyOf']);

function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}

function matchesType(v, t) {
  const actual = typeOf(v);
  if (t === 'number') return actual === 'number' || actual === 'integer';
  return actual === t;
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every(k => deepEqual(a[k], b[k]));
}

const ptr = (path, key) => `${path}/${String(key).replace(/~/g, '~0').replace(/\//g, '~1')}`;

export function compile(root) {
  const regexCache = new Map();
  const re = p => {
    if (!regexCache.has(p)) regexCache.set(p, new RegExp(p, 'u'));
    return regexCache.get(p);
  };

  // Check every keyword once, up front.
  (function audit(s, where) {
    if (typeof s !== 'object' || s === null) return;
    for (const k of Object.keys(s)) {
      if (ANNOTATIONS.has(k)) continue;
      if (!KEYWORDS.has(k)) throw new Error(`schema-lite: unsupported keyword "${k}" at ${where}`);
      if (k === 'unevaluatedProperties' && s[k] !== false) throw new Error(`schema-lite: only unevaluatedProperties: false is supported (${where})`);
      if (k === '$ref' && !/^#\/\$defs\/[A-Za-z0-9_]+$/.test(s[k])) throw new Error(`schema-lite: only local $defs references are supported (${where})`);
      if (k === 'pattern') re(s[k]);
    }
    for (const [k, sub] of Object.entries(s.properties || {})) audit(sub, `${where}/properties/${k}`);
    for (const [k, sub] of Object.entries(s.$defs || {})) audit(sub, `${where}/$defs/${k}`);
    if (s.items) audit(s.items, `${where}/items`);
    (s.anyOf || []).forEach((sub, i) => audit(sub, `${where}/anyOf/${i}`));
  })(root, '#');

  const resolve = ref => {
    const def = root.$defs && root.$defs[ref.slice('#/$defs/'.length)];
    if (!def) throw new Error(`schema-lite: unresolved ${ref}`);
    return def;
  };

  function check(s, v, path, errors) {
    if (s.$ref) return check(resolve(s.$ref), v, path, errors);
    const start = errors.length;
    const fail = (keyword, message) => errors.push({ path: path || '/', keyword, message });

    if (s.type && !matchesType(v, s.type)) { fail('type', `must be ${s.type}`); return false; }
    if ('const' in s && !deepEqual(v, s.const)) fail('const', `must be ${JSON.stringify(s.const)}`);
    if (s.enum && !s.enum.some(e => deepEqual(e, v))) fail('enum', `must be one of ${s.enum.map(e => JSON.stringify(e)).join(', ')}`);

    if (typeof v === 'string') {
      const len = [...v].length;
      if (s.minLength !== undefined && len < s.minLength) fail('minLength', `must have at least ${s.minLength} characters`);
      if (s.maxLength !== undefined && len > s.maxLength) fail('maxLength', `must have at most ${s.maxLength} characters`);
      if (s.pattern !== undefined && !re(s.pattern).test(v)) fail('pattern', 'has a value in the wrong form');
    }
    if (typeof v === 'number') {
      if (s.minimum !== undefined && v < s.minimum) fail('minimum', `must be at least ${s.minimum}`);
      if (s.maximum !== undefined && v > s.maximum) fail('maximum', `must be at most ${s.maximum}`);
    }
    if (Array.isArray(v)) {
      if (s.minItems !== undefined && v.length < s.minItems) fail('minItems', `must have at least ${s.minItems} items`);
      if (s.maxItems !== undefined && v.length > s.maxItems) fail('maxItems', `must have at most ${s.maxItems} items`);
      if (s.uniqueItems && v.some((x, i) => v.findIndex(y => deepEqual(x, y)) !== i)) fail('uniqueItems', 'must not repeat items');
      if (s.items) v.forEach((x, i) => check(s.items, x, ptr(path, i), errors));
    }
    if (typeOf(v) === 'object') {
      for (const k of s.required || []) if (!(k in v)) fail('required', `is missing "${k}"`);
      const props = s.properties || {};
      for (const [k, x] of Object.entries(v)) {
        if (props[k]) check(props[k], x, ptr(path, k), errors);
        else if (s.unevaluatedProperties === false) errors.push({ path: ptr(path, k), keyword: 'unevaluatedProperties', message: 'is not an allowed property' });
      }
    }
    if (s.anyOf) {
      const ok = s.anyOf.some(sub => { const tmp = []; check(sub, v, path, tmp); return tmp.length === 0; });
      if (!ok) fail('anyOf', 'does not match any allowed form');
    }
    return errors.length === start;
  }

  return function validate(value) {
    const errors = [];
    check(root, value, '', errors);
    return errors;
  };
}
