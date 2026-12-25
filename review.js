'use strict';
const el = id => document.getElementById(id);
const tracks = [null, null], labels = ['left', 'right'];
const generation = [0, 0];
let report;
function element(tag, value = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = value;
  node.className = className;
  return node;
}
function fmt(ms) {
  const two = x => String(Math.floor(x)).padStart(2, '0');
  return two(ms / 3600000) + ':' + two(ms / 60000 % 60) + ':' +
    two(ms / 1000 % 60) + '.' + String(ms % 1000).padStart(3, '0');
}
function groupRow(g) {
  const row = element('section', '', 'row'), meta = element('div', '', 'meta');
  const grid = element('div', '', 'grid');
  for (const flag of g.flags.length ? g.flags : ['aligned']) {
    meta.append(element('span', flag, 'tag ' + (flag === 'aligned' ? 'ok' : flag)));
  }
  if (g.startDelta !== undefined) {
    const signed = v => (v > 0 ? '+' : '') + v;
    meta.append(element('small', 'Δ ' + signed(g.startDelta) + ' / ' + signed(g.endDelta)));
  }
  for (const cues of [g.source, g.translation]) {
    const cell = element('div');
    if (!cues.length) cell.append(element('small', '— No matching cue'));
    for (const cue of cues) {
      const p = element('p');
      p.append(element('small', '#' + cue.id + '  ' + fmt(cue.start) + ' – ' + fmt(cue.end)),
        document.createTextNode(cue.text));
      cell.append(p);
    }
    grid.append(cell);
  }
  row.append(meta, grid);
  return row;
}
function render() {
  el('rows').replaceChildren();
  el('download').disabled = true;
  el('status').className = '';
  report = null;
  const error = tracks.find(x => x instanceof Error);
  if (error) {
    el('status').className = 'error';
    el('status').textContent = error.message;
    return;
  }
  if (tracks.includes(null)) {
    el('status').textContent = 'Choose two subtitle files or load the example.';
    return;
  }
  if (el('tol').value === '' || !el('tol').validity.valid) {
    el('status').textContent = 'Enter a whole number between 0 and 60,000 ms.';
    return;
  }
  const tolerance = el('tol').valueAsNumber;
  const groups = compare(...tracks, tolerance);
  report = { files: labels.map(id => el(id).textContent), tolerance, groups };
  const flags = groups.filter(g => g.flags.length);
  const visible = el('issues').checked ? flags : groups;
  el('status').textContent = groups.length + ' groups  ·  ' + flags.length + ' flagged  ·  ' +
    (visible.length ? 'Source / Translation' : 'No flags at this tolerance');
  el('download').disabled = false;
  let pos = 0;
  const next = () => {
    const batch = document.createDocumentFragment();
    visible.slice(pos, pos + 100).forEach(g => batch.append(groupRow(g)));
    pos += 100;
    if (pos < visible.length) {
      const more = element('button', 'Show more (' + (visible.length - pos) + ')');
      more.onclick = () => { more.remove(); next(); };
      batch.append(more);
    }
    el('rows').append(batch);
  };
  next();
}
const inputs = [el('source'), el('translation')];
let demo = false;
inputs.forEach((input, i) => input.onchange = async () => {
  const file = input.files[0];
  if (!file) return;
  if (demo) {
    demo = false;
    tracks.fill(null);
    el(labels[1 - i]).textContent = 'Choose another .srt';
  }
  const token = ++generation[i];
  el(labels[i]).textContent = file.name;
  tracks[i] = null;
  render();
  try {
    if (file.size > 8 * 1024 * 1024) throw new Error('Maximum size is 8 MiB per file');
    const raw = await file.arrayBuffer();
    if (token !== generation[i]) return;
    tracks[i] = parseTrack(new TextDecoder('utf-8', { fatal: true }).decode(raw));
  } catch (e) {
    if (token !== generation[i]) return;
    tracks[i] = new Error(file.name + ' · ' + e.message);
  }
  input.value = '';
  render();
});
el('demo').onclick = () => {
  demo = true;
  inputs.forEach((input, i) => { generation[i]++; input.value = ''; });
  el('left').textContent = 'Example · English';
  el('right').textContent = 'Ví dụ · Tiếng Việt';
  const sample = lines => parseTrack(lines.map(([a,b,s],i) =>
    [i+1, fmt(a) + ' --> ' + fmt(b), s].join('\n')).join('\n\n'));
  tracks[0] = sample([[0,2000,'It’s almost noon.'],[2300,5000,'Let’s catch the ferry.'],
    [5500,6600,'Hurry!'],[7100,9800,'We can still make it.']]);
  tracks[1] = sample([[0,2000,'Sắp trưa rồi.'],[2300,3400,'Đi thôi,'],[3400,5000,'ra bến phà nào.'],
    [7500,9800,'Mình vẫn còn kịp.']]);
  el('tol').value = '250';
  el('issues').checked = false;
  render();
};
el('tol').oninput = el('issues').onchange = render;
el('download').onclick = () => {
  if (!report) return;
  const link = element('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], {type:'application/json'}));
  link.download = 'caption-pair.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
};
render();
