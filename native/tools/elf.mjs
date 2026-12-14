/* A small reader for 32-bit little-endian ELF files (the TV's ARM binaries and libraries).
   Reads the header, the ELF interpreter, DT_NEEDED/DT_SONAME, and the dynamic symbols with their GNU symbol versions.

     node native/tools/elf.mjs check <binary>                      architecture, ABI, interpreter, needed libraries
     node native/tools/elf.mjs needed <binary> <tv-lib-dir> [out]  the Qt symbols the binary imports, typed from the TV's libraries
*/
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SHT_DYNSYM = 11, SHT_DYNAMIC = 6, SHT_VERSYM = 0x6fffffff, SHT_VERDEF = 0x6ffffffd, SHT_VERNEED = 0x6ffffffe;
const PT_INTERP = 3, DT_NEEDED = 1, DT_SONAME = 14;
const TYPES = ['NOTYPE', 'OBJECT', 'FUNC', 'SECTION', 'FILE', 'COMMON', 'TLS'];
const BINDS = ['LOCAL', 'GLOBAL', 'WEAK'];

export function readElf(buf) {
  if (buf.readUInt32BE(0) !== 0x7f454c46) throw new Error('not an ELF file');
  if (buf[4] !== 1) throw new Error('not a 32-bit ELF file');
  if (buf[5] !== 1) throw new Error('not little-endian');
  const u16 = o => buf.readUInt16LE(o), u32 = o => buf.readUInt32LE(o);
  const e = { type: u16(16), machine: u16(18), entry: u32(24), flags: u32(36) };
  const phoff = u32(28), shoff = u32(32), phentsize = u16(42), phnum = u16(44), shentsize = u16(46), shnum = u16(48);
  const cstr = o => { let end = o; while (end < buf.length && buf[end] !== 0) end++; return buf.toString('latin1', o, end); };

  e.interp = null;
  for (let i = 0; i < phnum; i++) {
    const p = phoff + i * phentsize;
    if (u32(p) === PT_INTERP) e.interp = cstr(u32(p + 4));
  }
  const sections = [];
  for (let i = 0; i < shnum; i++) {
    const s = shoff + i * shentsize;
    sections.push({ type: u32(s + 4), offset: u32(s + 16), size: u32(s + 20), link: u32(s + 24), entsize: u32(s + 36) });
  }
  const strAt = (sec, o) => cstr(sections[sec.link].offset + o);

  e.needed = []; e.soname = null;
  const dyn = sections.find(s => s.type === SHT_DYNAMIC);
  if (dyn) for (let o = dyn.offset; o < dyn.offset + dyn.size; o += 8) {
    const tag = u32(o), val = u32(o + 4);
    if (tag === 0) break;
    if (tag === DT_NEEDED) e.needed.push(strAt(dyn, val));
    if (tag === DT_SONAME) e.soname = strAt(dyn, val);
  }

  /* version index -> { name, file } (file is set for versions this object needs from another one) */
  const versions = new Map();
  const vd = sections.find(s => s.type === SHT_VERDEF);
  if (vd) for (let o = vd.offset, more = true; more;) {
    const ndx = u16(o + 4), aux = u32(o + 12), next = u32(o + 16);
    versions.set(ndx, { name: strAt(vd, u32(o + aux)), file: null, defined: true });
    more = next !== 0; o += next;
  }
  const vn = sections.find(s => s.type === SHT_VERNEED);
  if (vn) for (let o = vn.offset, more = true; more;) {
    const cnt = u16(o + 2), file = strAt(vn, u32(o + 4)), aux = u32(o + 8), next = u32(o + 12);
    for (let a = o + aux, i = 0; i < cnt; i++) {
      versions.set(u16(a + 6), { name: strAt(vn, u32(a + 8)), file, defined: false });
      a += u32(a + 12);
    }
    more = next !== 0; o += next;
  }

  e.symbols = [];
  const ds = sections.find(s => s.type === SHT_DYNSYM);
  const vs = sections.find(s => s.type === SHT_VERSYM);
  if (ds) for (let i = 0, n = ds.size / 16; i < n; i++) {
    const o = ds.offset + i * 16, info = buf[o + 12];
    const sym = { name: strAt(ds, u32(o)), value: u32(o + 4), size: u32(o + 8), type: TYPES[info & 15] || String(info & 15),
      bind: BINDS[info >> 4] || String(info >> 4), shndx: u16(o + 14), version: null, hidden: false };
    if (vs) { const v = u16(vs.offset + i * 2); sym.hidden = !!(v & 0x8000); const x = versions.get(v & 0x7fff); if (x) sym.version = x; }
    if (sym.name) e.symbols.push(sym);
  }
  return e;
}

/* What the TV can run: 32-bit ARM, soft-float ABI (EABI 5, float ABI soft), glibc's ld-linux.so.3 */
export const TV_ALLOWED_NEEDED = ['libQt5Quick.so.5', 'libQt5Qml.so.5', 'libQt5Gui.so.5', 'libQt5Core.so.5',
  'libdl.so.2', 'libpthread.so.0', 'libm.so.6', 'libc.so.6', 'ld-linux.so.3'];
export function checkTvBinary(e) {
  const problems = [];
  if (e.machine !== 40) problems.push(`machine ${e.machine}, expected 40 (ARM)`);
  if ((e.flags >>> 24) !== 5) problems.push(`EABI version ${e.flags >>> 24}, expected 5`);
  if (e.flags & 0x400) problems.push('hard-float ABI; the TV uses soft-float');
  if (e.interp !== '/lib/ld-linux.so.3') problems.push(`interpreter ${e.interp}, expected /lib/ld-linux.so.3`);
  for (const n of e.needed) if (!TV_ALLOWED_NEEDED.includes(n)) problems.push(`unexpected library ${n}`);
  const glibc = e.symbols.filter(s => s.shndx === 0 && s.version && /^GLIBC_/.test(s.version.name)).map(s => s.version.name);
  const newest = glibc.sort((a, b) => cmpVer(b, a))[0];
  if (newest && cmpVer(newest, 'GLIBC_2.27') > 0) problems.push(`needs ${newest}; build for glibc 2.27`);
  return problems;
}
const cmpVer = (a, b) => { const p = s => s.replace(/^\D+/, '').split('.').map(Number); const x = p(a), y = p(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };

/* The Qt symbols a binary imports, as "library version type name" lines, typed from the TV's own libraries */
export function neededQtSymbols(binary, libDir) {
  const e = readElf(fs.readFileSync(binary));
  const libs = new Map();
  for (const f of fs.readdirSync(libDir).filter(f => /^libQt5\w+\.so/.test(f))) {
    const l = readElf(fs.readFileSync(path.join(libDir, f)));
    const defs = new Map(l.symbols.filter(s => s.shndx !== 0).map(s => [s.name + '@' + (s.version ? s.version.name : ''), s]));
    libs.set(l.soname, defs);
  }
  const out = [];
  for (const s of e.symbols) {
    if (s.shndx !== 0 || !s.version || !s.version.file || !/^libQt5/.test(s.version.file)) continue;
    const def = libs.get(s.version.file)?.get(s.name + '@' + s.version.name);
    if (!def) throw new Error(`${s.name} (${s.version.name}) is not defined in ${s.version.file}`);
    out.push(`${s.version.file} ${s.version.name} ${def.type} ${def.size} ${s.name}`);
  }
  return out.sort();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, a, b, c] = process.argv.slice(2);
  if (cmd === 'check') {
    const e = readElf(fs.readFileSync(a)), p = checkTvBinary(e);
    console.log(`machine ${e.machine}, flags 0x${e.flags.toString(16)}, interp ${e.interp}\nneeded: ${e.needed.join(', ')}`);
    if (p.length) { console.error(p.map(x => `problem: ${x}`).join('\n')); process.exit(1); }
    console.log('ok: runs on the TV (32-bit ARM, soft-float, glibc <= 2.27)');
  } else if (cmd === 'needed') {
    const lines = neededQtSymbols(a, b);
    if (c) fs.writeFileSync(c, `# Qt symbols native Foyer imports: library version type size name. Regenerate with\n# node native/tools/elf.mjs needed <binary> <tv-lib-dir> native/stubs/needed-symbols.txt\n${lines.join('\n')}\n`);
    else console.log(lines.join('\n'));
    console.error(`${lines.length} symbols`);
  } else { console.error('usage: elf.mjs check <binary> | needed <binary> <tv-lib-dir> [out]'); process.exit(2); }
}
