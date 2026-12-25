'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
function run(t, track, ...args) {
  const cwd = mkdtempSync(join(tmpdir(), 'caption-pair-'));
  t.after(() => rmSync(cwd, {recursive: true, force: true}));
  writeFileSync(join(cwd, 'src.srt'), sample);
  writeFileSync(join(cwd, 'vi.srt'), track);
  return spawnSync(process.execPath, [join(__dirname, 'cli.js'), ...args, 'src.srt', 'vi.srt'],
    {encoding: 'utf8', cwd});
}
const sample = '1\n00:00:00,000 --> 00:00:02,000\nRiêng tư\n';
const shifted = sample.replace('00,000', '00,350');
test('aligned captions exit 0', t => {
  const r = run(t, sample);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /0 flagged/);
});
test('JSON exposes timing and identifiers only', t => {
  const r = run(t, shifted, '--json');
  assert.equal(r.status, 1);
  assert.deepEqual(JSON.parse(r.stdout), { tolerance: 250, groups: 1, flagged: [
    {at: 0, flags: ['timing'], source: ['1'], translation: ['1'], startDelta: 350, endDelta: 0}
  ]});
});
test('non-overlapping cues report missing and extra', t => {
  const r = run(t, sample.replace('00,000', '03,000').replace('02,000','04,000'),'--json');
  assert.equal(r.status, 1);
  assert.deepEqual(JSON.parse(r.stdout).flagged.map(x=>x.flags), [['missing'], ['extra']]);
});
test('threshold inclusive', t => assert.equal(run(t, shifted, '--tolerance', '350').status, 0));
test('reports invalid UTF-8 as an input error', t => {
  const r = run(t, Buffer.from([255]), '--json');
  assert.equal(r.status, 2);
  assert.equal(r.stdout, '');
});
test('rejects invalid tolerance or unknown flags', t => {
  for (const args of [['--tolerance=60001'], ['--tolerance=1.5'], ['--unknown']]) {
    assert.equal(run(t, sample, ...args).status, 2);
  }
});
