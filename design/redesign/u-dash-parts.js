/* Pieces shared by dashboards B and C: week strip and reminders */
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
  if (ev && !card.length) add(logo, `Book ${show.name}`, `Nothing on the card for ${fmtDay(ev.day)}`);
  if (c) {
    if (card.length && card.length < 3) add(ico(I.ring), 'Choose a main event', `Only ${plural(card.length, 'segment')} booked`);
    const missed = store.skipped.map((k) => k.split('@')).find(([sid]) => sid === show.id); if (missed) add(logo, 'Record a skipped show', fmtLong(+missed[1]), `${link.cal}?day=${missed[1]}`);
    if (c.tournament?.rounds) add(face('reymysterio') + face('bronbreakker'), 'Book the other semifinal', `Rey Mysterio vs Bron Breakker, ${c.tournament.name}`);
    const vacant = titles.filter((t) => !t.holders.length); if (vacant.length) add(belt(vacant[0]), `Crown ${vacant.length === 1 ? 'a champion' : 'champions'}`, vacant.map((t) => t.name).join(', '));
    const idle = titles.filter((t) => t.holders.length && t.id in LAST_DEFENSE && weeksSince(LAST_DEFENSE[t.id]) >= DEFENSE_WEEKS).sort((a, b) => LAST_DEFENSE[a.id] - LAST_DEFENSE[b.id]);
    idle.slice(0, 2).forEach((t) => add(belt(t), `${t.holders.map((h) => PEOPLE[h].name).join(' and ')} ${t.holders.length > 1 ? 'need' : 'needs'} a title defense`, `${weeksSince(LAST_DEFENSE[t.id])} weeks without one, ${shortTitle(t)}`));
    const quiet = c.stories.find((s) => weeksSince(s.day) >= STORY_WEEKS); if (quiet) add(face(quiet.a[0]), `Continue ${quiet.name}`, `No new chapter in ${weeksSince(quiet.day)} weeks`);
  }
  return out.slice(0, 5);
}
