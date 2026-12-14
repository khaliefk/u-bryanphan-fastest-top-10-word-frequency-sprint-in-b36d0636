const fs = require('fs');
const name = fs.readdirSync('/input')[0];
const buf = fs.readFileSync('/input/' + name);
const n = buf.length;

// Words of at most 10 letters are packed base-32, left-aligned, into an exact
// float64 integer key. Numeric order of keys is lexicographic order of words:
// a padding group is 0 and every letter group is 1..26, so a word that begins
// another sorts before it. Counting runs on a custom open-addressing table
// over those keys (Float64Array + Int32Array), so a short word never becomes
// a string. Key equality is exact, so hash collisions only cost a probe.
// Longer words go through a string Map. A file whose opening sample averages
// over 12 letters a word takes a native match-and-Map path instead, since
// V8 scans long runs faster than a byte loop in JS.
const POW32 = [1, 32, 1024, 32768, 1048576, 33554432, 1073741824,
  34359738368, 1099511627776, 35184372088832, 1125899906842624];

function decode(key) {
  let l = 10, kk = key;
  while (kk % 32 === 0) { kk /= 32; l--; }
  let v = key / POW32[10 - l];
  const codes = new Array(l);
  for (let i = l - 1; i >= 0; i--) {
    const g = v % 32;
    codes[i] = g + 96;
    v = (v - g) / 32;
  }
  return String.fromCharCode.apply(null, codes);
}

// The ten best so far, as parallel arrays. tw[i] is null while the word is
// still only a packed key; it is decoded lazily and cached.
const tc = [], tk = [], tw = [];
let wi = 0; // index of the worst entry in the ten

function lexCand(key, word, idx) {
  if (word === null && tw[idx] === null)
    return key < tk[idx] ? -1 : key > tk[idx] ? 1 : 0;
  const wa = word === null ? decode(key) : word;
  const wb = tw[idx] === null ? (tw[idx] = decode(tk[idx])) : tw[idx];
  return wa < wb ? -1 : wa > wb ? 1 : 0;
}
function recomputeWorst() {
  wi = 0;
  for (let i = 1; i < tc.length; i++)
    if (tc[i] < tc[wi] || (tc[i] === tc[wi] && lexCand(tk[i], tw[i], wi) > 0)) wi = i;
}
function consider(count, key, word) {
  if (tc.length < 10) {
    tc.push(count); tk.push(key); tw.push(word);
    if (tc.length === 1 || count < tc[wi] ||
        (count === tc[wi] && lexCand(key, word, wi) > 0)) wi = tc.length - 1;
    return;
  }
  if (count < tc[wi]) return;
  if (count === tc[wi] && lexCand(key, word, wi) >= 0) return;
  tc[wi] = count; tk[wi] = key; tw[wi] = word;
  recomputeWorst();
}

let longWords = false;
if (n > 32768) {
  const sample = buf.toString('latin1', 0, 16384).match(/[a-z]+/g);
  if (sample) {
    let letters = 0;
    for (const w of sample) letters += w.length;
    longWords = letters / sample.length > 12;
  }
}

if (longWords) {
  const words = buf.toString('latin1').match(/[a-z]+/g) || [];
  const m = new Map();
  for (const w of words) m.set(w, (m.get(w) || 0) + 1);
  for (const [w, c] of m) consider(c, 0, w);
} else {
  let cap = 1024;
  while (cap < n / 8) cap *= 2;
  if (cap > 524288) cap = 524288;
  let keys = new Float64Array(cap);
  let counts = new Int32Array(cap);
  let mask = cap - 1;
  let slots = [];
  let distinct = 0;
  let long = null, text = null;
  let i = 0;
  while (i < n) {
    let c = buf[i];
    if (c < 97 || c > 122) { i++; continue; }
    const start = i;
    let k = 0;
    while (i < n && i - start < 10) {
      c = buf[i];
      if (c < 97 || c > 122) break;
      k = k * 32 + (c - 96);
      i++;
    }
    if (i < n) {
      c = buf[i];
      if (c >= 97 && c <= 122) {
        // 11th letter: a long word, scanned to its end and counted as text.
        i++;
        while (i < n) {
          c = buf[i];
          if (c < 97 || c > 122) break;
          i++;
        }
        if (text === null) { text = buf.toString('latin1'); long = new Map(); }
        const w = text.slice(start, i);
        long.set(w, (long.get(w) || 0) + 1);
        continue;
      }
    }
    const key = k * POW32[10 - (i - start)];
    const h = Math.imul(((key / 4294967296) | 0) ^ (key | 0), 2654435761);
    let slot = (h ^ (h >>> 13)) & mask;
    for (;;) {
      const kk = keys[slot];
      if (kk === key) { counts[slot]++; break; }
      if (kk === 0) {
        keys[slot] = key;
        counts[slot] = 1;
        slots.push(slot);
        if (++distinct > cap * 0.75) {
          const ncap = cap * 2;
          const nkeys = new Float64Array(ncap);
          const ncounts = new Int32Array(ncap);
          const nmask = ncap - 1;
          const nslots = [];
          for (const s of slots) {
            const key2 = keys[s];
            const h2 = Math.imul(((key2 / 4294967296) | 0) ^ (key2 | 0), 2654435761);
            let sl = (h2 ^ (h2 >>> 13)) & nmask;
            while (nkeys[sl] !== 0) sl = (sl + 1) & nmask;
            nkeys[sl] = key2;
            ncounts[sl] = counts[s];
            nslots.push(sl);
          }
          cap = ncap; keys = nkeys; counts = ncounts; mask = nmask; slots = nslots;
        }
        break;
      }
      slot = (slot + 1) & mask;
    }
  }
  for (const s of slots) consider(counts[s], keys[s], null);
  if (long !== null) for (const [w, c] of long) consider(c, 0, w);
}

const order = tc.map((_, i) => i)
  .sort((a, b) => tc[b] - tc[a] || lexCand(tk[a], tw[a], b));
let out = '';
for (const i of order) out += (tw[i] === null ? decode(tk[i]) : tw[i]) + ' ' + tc[i] + '\n';
fs.writeFileSync('/output/' + name.slice(0, -3) + '.out', out);
