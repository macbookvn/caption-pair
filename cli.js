#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const { compare, parseTrack } = require('./pair.js');

const help = `Usage: caption-pair [options] source.srt translation.srt
  --tolerance MS   Allowed boundary difference, 0–60000 (default 250)
  --json           Output counts and flagged timings without caption text
  --help           Show help
Exit codes: 0 aligned, 1 review needed, 2 input error`;

function read(file) {
  const raw = fs.readFileSync(file);
  const text = new TextDecoder('utf-8', {fatal: true}).decode(raw);
  return parseTrack(text);
}

function main(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: {
      tolerance: { type: 'string', default: '250' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' }
    }
  });
  if (values.help) {
    console.log(help);
    return 0;
  }
  if (positionals.length !== 2) throw new Error(help);
  const tolerance = Number(values.tolerance);
  if (!/^\d+$/.test(values.tolerance) || tolerance > 60000) {
    throw new Error('Tolerance must be a whole number from 0 to 60000 ms');
  }
  const [source, translation] = positionals.map(read);
  const groups = compare(source, translation, tolerance);
  const flagged = groups.filter(g => g.flags.length).map(g => ({
    at: g.at, flags: g.flags,
    source: g.source.map(c => c.id), translation: g.translation.map(c => c.id),
    startDelta: g.startDelta ?? null, endDelta: g.endDelta ?? null
  }));
  if (values.json) {
    console.log(JSON.stringify({ tolerance, groups: groups.length, flagged }));
  } else {
    console.log(groups.length + ' groups, ' + flagged.length + ' flagged');
    for (const g of flagged) {
      const delta = g.startDelta === null ? '' : ' (start/end: ' + g.startDelta + '/' + g.endDelta + ' ms)';
      console.log(g.at + ' ms  ' + (g.source.join(',') || '-') + ' -> ' +
        (g.translation.join(',') || '-') + '  ' + g.flags.join(', ') + delta);
    }
  }
  return flagged.length ? 1 : 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error('caption-pair: ' + error.message);
  process.exitCode = 2;
}
