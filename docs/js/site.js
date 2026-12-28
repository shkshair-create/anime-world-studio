// Front page: fills the leaderboard, piece gallery, team and batch history from data files.
// Light on purpose: no 3D library is loaded here. Text is set with textContent only.
const $ = (id) => document.getElementById(id);

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

async function getJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error('data not available');
  return res.json();
}

function renderRanking(rank) {
  const box = $('ranking');
  const note = $('rank-note');
  if (!rank || !rank.entries || rank.entries.length === 0) {
    note.textContent = 'No scores yet.';
    return;
  }
  note.textContent = `Batch ${rank.latestBatch}, updated ${rank.updated}. Out of 100 per piece: automated checks 70, boss review 30.`;
  const table = el('table');
  const head = el('tr');
  ['Place', 'Agent', 'Piece', 'Score', 'Tier'].forEach((h) => head.append(el('th', h)));
  table.append(head);
  for (const e of rank.entries) {
    const tr = el('tr');
    tr.append(el('td', String(e.rank)), el('td', e.agent), el('td', e.pieceName), el('td', String(e.score)), el('td', e.tier));
    table.append(tr);
    if (e.notes && e.notes.length) {
      const nr = el('tr', null, 'rework');
      const td = el('td', 'Needs rework: ' + e.notes.join(' '));
      td.colSpan = 5;
      nr.append(td);
      table.append(nr);
    }
  }
  box.replaceChildren(table);
}

function renderGallery(cat) {
  const g = $('gallery');
  for (const p of cat.pieces) {
    const card = el('article', null, 'card');
    if (p.preview) {
      const img = el('img');
      img.loading = 'lazy';
      img.alt = `Picture of ${p.name}`;
      img.src = p.preview;
      img.width = 640;
      img.height = 360;
      card.append(img);
    } else {
      card.append(el('div', 'Picture coming soon', 'placeholder'));
    }
    card.append(el('h3', p.name), el('p', `${p.role} by ${p.agent}`, 'meta'), el('p', p.description));
    const link = el('a', p.view === 'audio' ? 'Listen to the sounds' : 'Open the 3D viewer');
    link.href = `viewer.html?piece=${encodeURIComponent(p.id)}`;
    card.append(link);
    g.append(card);
  }
}

function renderTeam(team) {
  const box = $('team');
  for (const a of team.agents) {
    const card = el('article', null, 'card');
    card.append(el('h3', a.name), el('p', a.role, 'meta'), el('p', a.does));
    box.append(card);
  }
}

function renderBatches(batches) {
  const box = $('batches');
  for (const b of batches) {
    const sec = el('div', null, 'note');
    sec.append(el('h3', `Batch ${b.batch}`), el('p', `${b.date}. ${b.summary || ''}`));
    box.append(sec);
  }
}

(async () => {
  const [cat, team, batches] = await Promise.all([
    getJson('data/catalog.json'),
    getJson('data/team.json'),
    getJson('data/batches.json'),
  ]);
  renderTeam(team);
  renderGallery(cat);
  renderBatches(batches);
  try {
    renderRanking(await getJson('data/ranking.json'));
  } catch (err) {
    $('rank-note').textContent = 'Scores are not published yet.';
  }
})().catch(() => {
  $('rank-note').textContent = 'The page could not load its data. Try again in a minute.';
});
