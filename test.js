'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {parseTrack, compare} = require('./pair.js');
const cue = (start,end) => ({start,end});
const example = '1\n00:00:00,000 --> 00:00:01,000\nBến phà\nHẹn gặp lại.';
test('UTF-8, BOM, CRLF, multiline', () => {
  assert.deepEqual(parseTrack('\uFEFF' + example.replaceAll('\n','\r\n')),
    [{id:'1',start:0,end:1000,text:'Bến phà\nHẹn gặp lại.'}]);
});
test('rejects malformed, overlapping and empty input', () => {
  for (const data of ['', '??',example.replace('000 -->','1234 -->'),
    example.replace('01,000','00,000'),example+'\n\n'+example,example+'\n'+example])
    assert.throws(() => parseTrack(data));
});
test('a missing cue does not shift later pairs', () => {
  const [a,b,c] = [cue(0,10), cue(10,20), cue(20,30)];
  assert.deepEqual(compare([a,b,c],[a,c]).map(g=>g.flags), [[],['missing'],[]]);
});
test('adjacent cues have zero overlap', () => {
  assert.deepEqual(compare([cue(0,10)],[cue(10,20)]).map(g=>g.flags), [['missing'],['extra']]);
});
test('split and merge', () => {
  const a=[cue(0,20)], b=[cue(0,10),cue(10,20)];
  assert.deepEqual(compare(a,b)[0].flags,['split']);
  assert.deepEqual(compare(b,a)[0].flags,['merged']);
});
test('regrouping', () => {
  const groups=compare([cue(0,30),cue(30,60)],[cue(0,20),cue(20,40),cue(40,60)]);
  assert.deepEqual(groups.map(g=>g.flags),[['regrouped']]);
});
test('tolerance is inclusive and signed deltas describe translation', () => {
  const a=[cue(0,1000)], b=[cue(250,950)];
  const g=compare(a,b,250)[0];
  assert.deepEqual([g.startDelta,g.endDelta,g.flags],[250,-50,[]]);
  assert.deepEqual(compare(a,b,249)[0].flags,['timing']);
  assert.throws(()=>compare(a,b,-1));
});
test('split and timing may co-exist', () => {
  assert.deepEqual(compare([cue(0,3000)],[cue(400,1200),cue(1200,3000)])[0].flags,['split','timing']);
});
test('low overlap stays unmatched', () => {
  assert.equal(compare([cue(0,100)],[cue(51,151)]).length,2);
  assert.equal(compare([cue(0,100)],[cue(50,150)]).length,1);
});
test('every cue is represented once on long tracks', () => {
  const a=Array.from({length:5000},(_,i)=>cue(i*100,i*100+95));
  const b=a.filter((_,i)=>i%9!==0);
  const result=compare(a,b);
  assert.deepEqual(result.flatMap(g=>g.source),a);
  assert.deepEqual(result.flatMap(g=>g.translation),b);
});
