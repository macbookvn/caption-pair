/* Caption Pair • MIT. Compare two ordered, single-speaker SRT tracks offline. */
'use strict';

function parseTrack(source) {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!text.trim()) throw new Error('Empty file');
  const time = /^(\d{2,}):([0-5]\d):([0-5]\d)[,.](\d{3})$/;
  let last = 0;
  return text.trim().split(/\n(?:[ \t]*\n)+/).map((block, i) => {
    const [id, timing = '', ...lines] = block.split('\n');
    const fail = reason => { throw new Error('Cue ' + (i + 1) + ' · ' + reason); };
    function ms(s) {
      const parts = time.exec(s);
      if (!parts) fail('Invalid timestamp');
      const [, h, m, sec, ms] = parts.map(Number);
      const result = ((h * 60 + m) * 60 + sec) * 1000 + ms;
      if (!Number.isSafeInteger(result)) fail('Time out of range');
      return result;
    }
    if (!/^\d+$/.test(id.trim()) || !lines.join('').trim()) fail('Expected number, timing and text');
    if (lines.some(x => /^\s*\d+:\d+:\d+[,.]\d+\s*-->/.test(x))) fail('Missing blank line');
    const match = /^(\S+)\s*-->\s*(\S+?)(?:\s+.*)?$/.exec(timing.trim());
    if (!match) fail('Missing timing line');
    const start = ms(match[1]), end = ms(match[2]);
    if (end <= start) fail('End must be after start');
    if (start < last) fail('Track overlaps or is out of order');
    last = end;
    return { id: id.trim(), start, end, text: lines.join('\n') };
  });
}

// Join cues that share at least half the shorter interval. Connected components
// keep a translation split across multiple cues together even after a missing cue.
function compare(a, b, tolerance = 250) {
  if (!Number.isFinite(tolerance) || tolerance < 0) throw new Error('Invalid tolerance');
  const parent = Array.from({ length: a.length + b.length }, (_, i) => i);
  function root(i) {
    while (i !== parent[i]) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    const x = a[i], y = b[j];
    const shared = Math.min(x.end, y.end) - Math.max(x.start, y.start);
    if (shared * 2 >= Math.min(x.end - x.start, y.end - y.start)) {
      parent[root(a.length + j)] = root(i);
    }
    if (x.end <= y.end) i++;
    if (x.end >= y.end) j++;
  }
  const groups = new Map();
  function add(cue, index, side) {
    const key = root(index);
    if (!groups.has(key)) groups.set(key, { source: [], translation: [], at: cue.start });
    const g = groups.get(key);
    g.at = Math.min(cue.start, g.at);
    g[side].push(cue);
  }
  a.forEach((x, n) => add(x, n, 'source'));
  b.forEach((x, n) => add(x, n + a.length, 'translation'));
  return Array.from(groups.values()).sort((x, y) => x.at - y.at).map(g => {
    const x = g.source, y = g.translation;
    const flags = [];
    if (!x.length) flags.push('extra');
    else if (!y.length) flags.push('missing');
    else {
      g.startDelta = y[0].start - x[0].start;
      g.endDelta = y[y.length - 1].end - x[x.length - 1].end;
      if (x.length > 1 || y.length > 1) {
        flags.push(x.length === 1 ? 'split' : y.length === 1 ? 'merged' : 'regrouped');
      }
      if (Math.max(Math.abs(g.startDelta), Math.abs(g.endDelta)) > tolerance) flags.push('timing');
    }
    return { ...g, flags };
  });
}

if (typeof module !== 'undefined') module.exports = { parseTrack, compare };
