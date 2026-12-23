/* Pieces shared by the dashboards and booking: sample cards, week strip (version B only) and reminders */
/* Sample running orders and last defenses, shared by versions B and C. Invented. Each row: kind, label, side a, side b. */
const CARD = {
  raw: [['Promo', 'Seth Rollins and Gunther', ['sethrollins'], ['gunther']], ['Match', 'Rhea Ripley vs Asuka', ['rhearipley'], ['asuka']], ['Match', 'Penta vs Finn Bálor', ['penta'], ['finnbalor']], ['Promo', 'Becky Lynch', ['beckylynch']], ['Match', 'Sheamus vs Bronson Reed', ['sheamus'], ['bronsonreed']]],
  nxt: [['Match', 'Je’Von Evans vs Myles Borne', ['jevonevans'], ['mylesborne']]],
  smackdown: [],
};
const LAST_DEFENSE = { r1: at(3, 1, 0), r2: at(4, 1, 0), r3: at(3, 4, 0), r4: at(3, 3, 0), r5: at(4, 1, 0), s1: at(3, 4, 4), s2: at(3, 1, 4), s3: at(4, 1, 4), s4: at(4, 1, 4), s5: at(2, 4, 4), n1: at(3, 4, 1), n2: at(3, 3, 1), n3: at(4, 1, 1), n4: at(3, 2, 1), n5: at(3, 4, 1) };
const DEFENSE_WEEKS = 4, STORY_WEEKS = 2;

const weeksSince = (d) => Math.floor((store.today - d) / 7);
const shortTitle = (t) => t.name.replace(/ Championship$/, '');
const soon = 'href="#" data-soon';

/* ── Cards: one list of segments per event, edited in u-booking.html ── */
const sampleCard = (ev) => (ev.kind === 'show' && ev.day === START_TODAY + ev.show.day ? CARD[ev.show.id] || [] : [])
  .map(([kind, , a, b], i) => ({ id: `s${i}`, kind: kind.toLowerCase(), format: '1v1', sides: b ? [a, b] : [a], stip: 'Normal', promo: b ? 'Face to face' : 'In-ring promo' }))
  .concat(ev.kind === 'ple' ? (PLE_CARDS[ev.ple.id] || []).filter((_, i) => !ev.night || i % 2 === ev.night - 1).map((m, i) => ({ id: `p${i}`, kind: 'match', format: '1v1', sides: [m.a, m.b], stip: 'Normal', title: store.titles.find((t) => m.a.concat(m.b).some((x) => t.holders.includes(x)) && t.type !== 'Tag')?.id })) : []);
const cardOf = (ev) => (ev ? store.cards?.[ev.key] || sampleCard(ev) : []);
const segNames = (seg) => seg.sides.map((ids) => ids.map((id) => PEOPLE[id].name).join(' and ')).join(seg.kind === 'match' ? ' vs ' : ' and ');
const cardRows = (ev) => cardOf(ev).map((s) => [s.kind === 'match' ? 'Match' : 'Promo', segNames(s), s.sides[0], s.sides.length > 1 ? s.sides.slice(1).flat() : undefined]);

function week() {
  const start = store.today - (store.today % 7);
  return `<nav class="week" aria-label="This week">${DAYS.map((name, i) => {
    const d = start + i, evs = eventsOn(d), head = `<span class="n">${name.slice(0, 3)}<b>${dayOfMonth(d)}</b></span>`, now = d === store.today ? ' now' : '';
    if (!evs.length) return `<div class="wd${now}">${head}</div>`;
    const ev = evs.find((e) => e.kind === 'ple') || evs[0], st = statusOf(ev);
    const art = ev.kind === 'show' ? showLogo(ev.show) : ev.ple.logo ? `<img class="logo" src="${esc(ev.ple.logo)}" alt="${esc(ev.ple.name)}">` : `<span class="wordmark">${esc(ev.ple.name)}</span>`;
    return `<a class="wd has${now}${st === 'skipped' ? ' off' : ''}" style="--c:${ev.kind === 'show' ? ev.show.color : '#e0b25a'}" href="${evs.length === 1 && ev.kind === 'show' ? link.dash(ev.show.id) : `${link.cal}?day=${d}`}">${head}${art}<span class="st">${evs.length > 1 ? `+${evs.length - 1}` : st === 'done' ? `★ ${ratingOf(ev.key)}` : st === 'skipped' ? 'Skipped' : d === store.today ? 'Today' : ''}</span></a>`;
  }).join('')}</nav>`;
}

/* Reminders come from what is already recorded; nothing here asks for extra data */
function todos(show, c, ev, card) {
  const out = [], add = (art, title, text, href) => out.push({ art, title, text, href });
  const logo = showLogo(show), belt = (t) => (t.img ? `<img class="belt" src="${esc(t.img)}" alt="">` : ico(I.belt));
  const titles = store.titles.filter((t) => t.show === show.id);
  if (!rosterOf(show.id).length) add(ico(I.people), 'Sign a roster', 'Nobody belongs to this show yet', link.setup(show.id) + '#roster');
  if (!titles.length) add(ico(I.belt), 'Add a championship', 'This show has no titles', link.setup(show.id) + '#titles');
  if (ev && !card.length) add(logo, `Book ${show.name}`, `Nothing on the card for ${fmtDay(ev.day)}`, link.book(ev.key));
  const booked = cardOf(ev); // what is already on the card stops being a reminder
  if (c) {
    if (card.length && card.length < 3) add(ico(I.ring), 'Choose a main event', `Only ${plural(card.length, 'segment')} booked`, link.book(ev.key));
    const missed = store.skipped.map((k) => k.split('@')).find(([sid]) => sid === show.id); if (missed) add(logo, 'Record a skipped show', fmtLong(+missed[1]), `${link.cal}?day=${missed[1]}`);
    if (c.tournament?.rounds && !booked.some((s) => s.tour)) add(face('reymysterio') + face('bronbreakker'), 'Book the other semifinal', `Rey Mysterio vs Bron Breakker, ${c.tournament.name}`);
    const vacant = titles.filter((t) => !t.holders.length); if (vacant.some((t) => !booked.some((s) => s.title === t.id))) add(belt(vacant[0]), `Crown ${vacant.length === 1 ? 'a champion' : 'champions'}`, vacant.map((t) => t.name).join(', '));
    const idle = titles.filter((t) => t.holders.length && !booked.some((s) => s.title === t.id) && t.id in LAST_DEFENSE && weeksSince(LAST_DEFENSE[t.id]) >= DEFENSE_WEEKS).sort((a, b) => LAST_DEFENSE[a.id] - LAST_DEFENSE[b.id]);
    idle.slice(0, 2).forEach((t) => add(belt(t), `${t.holders.map((h) => PEOPLE[h].name).join(' and ')} ${t.holders.length > 1 ? 'need' : 'needs'} a title defense`, `${weeksSince(LAST_DEFENSE[t.id])} weeks without one, ${shortTitle(t)}`));
    const quiet = c.stories.find((s) => weeksSince(s.day) >= STORY_WEEKS && !booked.some((x) => x.story === s.name)); if (quiet) add(face(quiet.a[0]), `Continue ${quiet.name}`, `No new chapter in ${weeksSince(quiet.day)} weeks`);
  }
  return out.slice(0, 5);
}

/* ── Booking model: shared by u-booking.html and u-results.html ── */
/* Formats come from the MyGM booking prototype. Their real My Universe list is still to be confirmed. */
const FORMATS = [['1v1', '1 vs 1', [1, 1], 'Singles'], ['3way', 'Triple threat', [1, 1, 1], 'Singles'], ['4way', 'Fatal 4-way', [1, 1, 1, 1], 'Singles'], ['5way', '5-way', [1, 1, 1, 1, 1], 'Singles'], ['6way', '6-way', [1, 1, 1, 1, 1, 1], 'Singles'], ['2v2', 'Tag team', [2, 2], 'Tag'], ['3v3', '6-person tag', [3, 3], 'Tag'], ['2v2v2', 'Triple threat tag', [2, 2, 2], 'Tag'], ['1v2', '1 vs 2', [1, 2], 'Handicap'], ['1v3', '1 vs 3', [1, 3], 'Handicap']];
const PROMOS = [['In-ring promo', [1], 'One wrestler takes the microphone.', I.story], ['Call out', [1, 1], 'Someone gets challenged.', I.bell], ['Face to face', [1, 1], 'Two rivals share the ring.', I.ring], ['Tag call out', [2, 2], 'One team challenges another.', I.group], ['Turn', [1], 'A face goes heel, or the other way.', I.people]];
const sizesOf = (s) => (s.kind === 'match' ? FORMATS.find((f) => f[0] === s.format)[2] : PROMOS.find((p) => p[0] === s.promo)[1]);

/* Which MyGM texture tells what is at stake */
const sceneOf = (s) => {
  if (s.kind === 'promo') return s.promo === 'Turn' ? 't-turn' : sizesOf(s).length > 1 ? 't-face' : 't-solo';
  return s.title ? 't-champ' : s.tour ? 't-stat' : s.story ? 't-rival' : sizesOf(s).length > 2 ? 't-multi' : 't-main';
};

const same = (x, y) => x.length === y.length && x.every((v) => y.includes(v));
const has = (seg, ids) => ids.every((id) => seg.sides.flat().includes(id));
const titleOf = (id) => store.titles.find((t) => t.id === id);

const openTies = (t) => (t.rounds ? t.rounds.flatMap(([round, ties]) => ties.filter(([a, b, w]) => a && b && w === -1).map(([a, b]) => ({ a, b, label: `${t.name}, ${round.toLowerCase().replace(/s$/, '')}` }))) : []);

/* Rosters, titles, stories and tournaments an event can use, and what each segment can count for */
function contextOf(ev) {
  const show = ev.show || null, showIds = show ? [show.id] : ev.ple.shows;
  const pool = showIds.flatMap(rosterOf).sort((a, b) => b.ovr - a.ovr);
  const titles = store.titles.filter((t) => showIds.includes(t.show));
  const stories = showIds.flatMap((id) => SHOW_CONTENT[id]?.stories || []);
  const tours = showIds.map((id) => SHOW_CONTENT[id]?.tournament).filter(Boolean);
  /* ── What a segment can count for, worked out from who is in it ── */
  const titlesFor = (s) => {
    const sizes = sizesOf(s), ids = s.sides.flat();
    if (s.kind !== 'match' || ids.length !== sizes.flat().reduce((a, b) => a + b, 0) || new Set(sizes).size > 1) return [];
    return titles.filter((t) => sizes[0] === (t.type === 'Tag' ? 2 : 1) && ids.every((id) => PEOPLE[id].gender === t.gender) && (!t.holders.length || s.sides.some((x) => same(x, t.holders))));
  };
  const storiesFor = (s) => stories.filter((x) => (x.b ? s.sides.some((y) => x.a.every((i) => y.includes(i))) && s.sides.some((y) => x.b.every((i) => y.includes(i))) : has(s, x.a)));
  const tourFor = (s) => (s.kind === 'match' && s.format === '1v1' ? tours.flatMap(openTies).find((x) => has(s, [x.a, x.b]))?.label : '') || '';
  return { show, showIds, pool, titles, stories, tours, titlesFor, storiesFor, tourFor };
}
/* The card as it stands; a sample card nobody opened yet gets its stories suggested */
function cardFor(ev, ctx) {
  const card = structuredClone(cardOf(ev));
  if (!store.cards?.[ev.key]) card.forEach((s) => { s.story ||= ctx.storiesFor(s)[0]?.name; });
  return card;
}
/* ?event=raw@91, ?show=raw, or the nearest one */
function eventFromUrl() {
  const q = new URLSearchParams(location.search), [kid, kday] = (q.get('event') || '').split('@');
  return (kday && eventsOn(+kday).find((e) => e.key === `${kid}@${kday}`)) || nextEvent((e) => !q.get('show') || (e.kind === 'show' && e.show.id === q.get('show'))) || nextEvent();
}

/* ── Recorded results: what the player closed in u-results.html feeds every other screen ── */
const def = (m) => (m.win < 0 ? `${names(m.a)} vs ${names(m.b)}, ${m.win === -1 ? 'draw' : 'no contest'}` : `${names(m.win ? m.b : m.a)} def. ${names(m.win ? m.a : m.b)}`);
Object.assign(LAST_DEFENSE, store.defended);
Object.entries(store.aligns || {}).forEach(([id, align]) => { PEOPLE[id].align = align; });
for (const x of store.chapters || []) { const s = Object.values(SHOW_CONTENT).flatMap((c) => c.stories).find((y) => y.name === x.name); if (s) { s.chapters += 1; if (x.day >= s.day) { s.last = x.last; s.day = x.day; } } }
for (const x of store.ties || []) for (const { tournament: t } of Object.values(SHOW_CONTENT)) t?.rounds?.forEach(([, list], r) => list.forEach((tie, i) => {
  if (tie[2] !== -1 || ![tie[0], tie[1]].includes(x.a) || ![tie[0], tie[1]].includes(x.b)) return;
  tie[2] = tie[0] === x.winner ? 0 : 1;
  const next = t.rounds[r + 1]?.[1][Math.floor(i / 2)]; if (next) next[i % 2] = x.winner;
  if (list.every((y) => y[2] !== -1)) { t.stage = t.rounds[r + 1]?.[0] || 'Finished'; t.note = next ? `${PEOPLE[next[0]].name} vs ${PEOPLE[next[1]].name} can be booked` : `${PEOPLE[x.winner].name} wins it`; }
}));
for (const s of store.shows) { const ev = lastDone(s.id), res = ev && store.results?.[ev.key]; if (res && SHOW_CONTENT[s.id]) SHOW_CONTENT[s.id].latest = res.latest; }
