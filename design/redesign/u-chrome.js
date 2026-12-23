/* My Universe prototypes: header, show switcher, tab bar, sheets and shared card pieces.
   Two levels: the switcher picks the level (universe or one show), the second row lists that level's sections. */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const ico = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
/* Our own solid glyphs name the sections: ring, mask, belt, card, bell, microphone. Thin strokes stay for small tools (search, close, add). */
const solid = (d) => `<path class="s" fill-rule="evenodd" d="${d}"/>`;
const I = {
  ring: solid('M2 3h4v15H2zM18 3h4v15h-4zM6 5h12v2.200H6zM6 9.200h12v2.200H6zM6 13.400h12v2.200H6zM0 18h24v4H0z'),
  people: solid('M5 2.500h14l2 5.500-.8 7.500L16 22.500H8l-4.200-7L3 8zM5.500 8.300c2.800-.3 4.700.7 5.500 3.700-3 .8-5 0-5.500-3.700zM18.500 8.300c-2.800-.3-4.700.7-5.500 3.700 3 .8 5 0 5.500-3.700zM8.500 15.500h7l1 2-2 2.500h-5l-2-2.500zM11.200 2.500h1.600L12 7.500z'),
  book: solid('M4 4h4V2h8v2h4v18H4zM7.500 8.500V11h9V8.500zM7.500 13v2.500h9V13zM7.500 17.300v2.200h5v-2.200z'),
  cal: solid('M2.500 4H6V1.800h3V4h6V1.800h3V4h3.500v17.500h-19zM5.500 10v3.500h3.300V10zM10.300 10v3.500h3.400V10zM15.200 10v3.500h3.300V10zM5.500 15v3.500h3.300V15zM10.300 15v3.500h3.400V15z'),
  belt: solid('M8 4.500h8l3 7.500-3 7.500H8L5 12zM12 7.500L9.300 12l2.700 4.500 2.700-4.500zM0 8.300h4.700L3.300 12l1.400 3.700H0zM24 8.300h-4.700l1.400 3.700-1.400 3.700H24z'),
  universe: solid('M5 4h4.300L6.300 20H2zM12 4h4.300l-3 16H9zM19 4h4.300l-3 16H16z'),
  story: solid('M16 1.800a6.200 6.200 0 110 12.400 6.200 6.200 0 010-12.400zM9 10.800a8.300 8.300 0 004.300 4.300L4.500 22.200 1.800 19.500z'),
  group: solid('M12 2.500a4.300 4.300 0 110 8.600 4.300 4.300 0 010-8.600zM5 21.500c0-5.500 2.700-9 7-9s7 3.500 7 9zM4 7.500a2.700 2.700 0 110 5.400 2.700 2.700 0 010-5.400zM20 7.500a2.700 2.700 0 110 5.400 2.700 2.700 0 010-5.400zM0 20c0-3.500 1.300-5.800 4.300-5.800-1 1.700-1.500 3.600-1.500 5.800zM24 20c0-3.500-1.300-5.800-4.300-5.800 1 1.700 1.500 3.600 1.500 5.800z'),
  trophy: solid('M7 2h10v2h4.500v3c0 3-2 5.200-4.800 5.600-.8 1.600-1.900 2.600-3.200 3V18H17v4H7v-4h3.500v-2.400c-1.300-.4-2.400-1.400-3.200-3C4.500 12.200 2.500 10 2.500 7V4H7zM5 6.300V7c0 1.500.8 2.600 2 3V6.300zM19 6.300V7c0 1.500-.8 2.600-2 3V6.300z'),
  bracket: solid('M1.500 3h9.200v7.300H15v3.400h-4.300V21H1.500v-3.500h5.700v-11H1.500zM16.500 9h6v6h-6z'),
  clock: solid('M12 1.800a10.200 10.200 0 110 20.400 10.200 10.200 0 010-20.400zM10.700 6v6.800l4.700 2.900 1.400-2.200-3.400-2.100V6z'),
  bell: solid('M12 2.500c4.700 0 8.300 3.600 8.300 8.300V15H23v3.300H1V15h2.700v-4.200c0-4.700 3.600-8.300 8.300-8.300zM9 19.700h6V22H9z'),
  gear: solid('M2 5h9v3.400H2zM12.500 3h4v7.400h-4zM18 5h4v3.400h-4zM2 15.600h4V19H2zM7.500 13.600h4V21h-4zM13 15.600h9V19h-9z'),
  more: solid('M2.800 9.500H7L6 14.500H1.800zM10.400 9.500h4.200l-1 5H9.400zM18 9.500h4.200l-1 5H17z'),
  skip: solid('M3 4l11 8-11 8zM16 4h4v16h-4z'),
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>',
  up: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  warn: '<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>',
};

/* ── Accent ── */
function onColor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
  return .2126 * r + .7152 * g + .0722 * b > .32 ? '#111' : '#fff';
}
function setAccent(show) {
  const s = document.documentElement.style;
  document.documentElement.dataset.level = show ? 'show' : 'universe';
  if (!show) { ['--accent', '--accent-on', '--stage-bg'].forEach((p) => s.removeProperty(p)); return; }
  s.setProperty('--accent', show.color);
  s.setProperty('--accent-on', onColor(show.color));
  s.setProperty('--stage-bg', show.bg ? `url("${show.bg}")` : 'none');
}

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
const showLogo = (s, cls = 'logo') => (s.logo ? `<img class="${cls}" src="${esc(s.logo)}" alt="${esc(s.name)}">` : `<span class="${cls} wordmark">${esc(s.name || 'New show')}</span>`);
const face = (id, lazy = true) => { const p = PEOPLE[id]; return `<img src="${p.img}" alt=""${lazy ? ' loading="lazy"' : ''}>`; };
const names = (ids) => ids.map((id) => esc(PEOPLE[id].name)).join(' &amp; ');
const side = (ids) => `<div class="ph${ids.length > 1 ? ' duo' : ''}">${ids.map((id) => face(id)).join('')}</div>`;
const versus = (a, b) => `<div class="photos${b ? ' is-vs' : ''}">${side(a)}${b ? `${side(b)}<span class="vs-art"></span>` : ''}</div>`;

/* ── Navigation ── */
// Three dashboards are being compared: remember which one the reviewer opened last
const DASH = { a: 'u-dashboard.html', b: 'u-dashboard-b.html', c: 'u-dashboard-c.html' };
const dashFile = () => DASH[sessionStorage.getItem('wb-dash')] || DASH.c; // C is the approved one
const link = { dash: (id) => `./${dashFile()}?show=${encodeURIComponent(id)}`, cal: './u-calendar.html', book: (key) => `./u-booking.html?event=${encodeURIComponent(key)}`, results: (key) => `./u-results.html?event=${encodeURIComponent(key)}`, uni: './u-universe.html', setup: (id) => `./u-show-setup.html?show=${encodeURIComponent(id)}` };
// Booking opens the next show of that brand
const bookOf = (id) => { const ev = nextEvent((e) => e.kind === 'show' && e.show.id === id); return ev ? link.book(ev.key) : ''; };
const resultsOf = (id) => { const ev = nextEvent((e) => e.kind === 'show' && e.show.id === id); return ev ? link.results(ev.key) : ''; };
const SECTIONS = {
  universe: () => [
    ['Home', link.uni, I.universe], ['Calendar', link.cal, I.cal], ['Wrestlers', '', I.people], ['Titles', '', I.belt], ['Stories', '', I.story],
    ['Stables', '', I.group], ['Tournaments', '', I.bracket], ['Record Book', '', I.trophy], ['PLE history', '', I.clock],
  ],
  show: (id) => [
    ['Home', link.dash(id), I.ring], ['Roster', '', I.people], ['Titles', '', I.belt], ['Booking', bookOf(id), I.book],
    ['Results', resultsOf(id), I.bell], ['History', '', I.clock], ['Setup', link.setup(id), I.gear],
  ],
};
const navLink = ([label, href], current) => `<a href="${href || '#'}"${href ? '' : ' data-soon'}${label === current ? ' aria-current="page"' : ''}>${label}</a>`;

function renderChrome({ show = null, section, preview = false }) {
  setAccent(show);
  const sections = show && !preview ? SECTIONS.show(show.id) : show ? [['New show', '#', I.plus]] : SECTIONS.universe();
  const next = nextEvent();
  const order = [...store.shows].sort((a, b) => a.day - b.day);
  const bookTo = show ? bookOf(show.id) : next ? link.book(next.key) : '';
  const bookHref = bookTo && !preview ? `href="${bookTo}"` : 'href="#" data-soon';
  const bookLabel = next ? (next.kind === 'show' ? next.show.name : next.ple.name) : 'the next show';
  $('#chrome').innerHTML = `
    <header class="top">
      <div class="bar">
        <a class="sym" href="${link.uni}" aria-label="${esc(store.universe)} universe"><img src="../../src/assets/brand/symbol-satin-gold.svg" alt="" width="30" height="30"></a>
        <nav class="switch" aria-label="Universe and shows">
          <a class="lv uni" href="${link.uni}"${show ? '' : ' aria-current="true"'}>${ico(I.universe)}<span><b>Universe</b></span></a>
          ${order.map((s) => {
            return `<a class="lv" style="--c:${s.color};--c-on:${onColor(s.color)}" href="${link.dash(s.id)}"${show && show.id === s.id ? ' aria-current="true"' : ''}>${showLogo(s)}</a>`;
          }).join('')}
          <a class="lv add" href="./u-show-setup.html?show=new" aria-label="Add a show"${preview ? ' aria-current="true"' : ''}>${ico(I.plus)}</a>
        </nav>
        <a class="date" href="${link.cal}"><b>${fmtDay(store.today).replace(', ', ',<wbr> ').replace(/ (\d+)$/, '&nbsp;$1')}</b><span>Year 1 · Week ${weekOf(store.today)}</span></a>
      </div>
      <div class="sub-bar">
        <nav class="sections" aria-label="${show ? esc(show.name || 'New show') : 'Universe'} sections">${sections.map((x) => navLink(x, section)).join('')}</nav>
        ${preview || section === 'Booking' || section === 'Results' ? '' : `<a ${bookHref} class="btn btn-accent cut-s cta">Book ${esc(show ? show.name : bookLabel)} ›</a>`}
      </div>
    </header>
    <nav class="tabbar" aria-label="Main sections">
      ${sections.slice(0, 2).map(([l, h, i]) => `<a href="${h || '#'}"${h ? '' : ' data-soon'}${l === section ? ' aria-current="page"' : ''}>${ico(i)}${l}</a>`).join('')}
      <a ${bookHref} class="book"><span class="fab">${ico(I.book)}</span>Book</a>
      ${sections.length > 2 ? (([l, h, i]) => `<a href="${h || '#'}" data-soon>${ico(i)}${l}</a>`)(sections[2]) : '<span></span>'}
      <button type="button" id="more-btn" aria-haspopup="dialog">${ico(I.more)}More</button>
    </nav>
    <dialog class="sheet" id="more" aria-labelledby="more-title">
      <span class="grab"></span>
      <div class="dlg-head"><span class="kick">${esc(store.universe)} · Year 1</span><h2 id="more-title">${show ? esc(show.name || 'New show') : 'Universe'}</h2><button class="icon-btn" data-close aria-label="Close">${ico(I.x)}</button></div>
      <div class="dlg-body">
        <div class="more-grid">${sections.slice(preview ? 0 : 3).map(([l, h, i]) => `<a href="${h || '#'}"${h ? '' : ' data-soon'}>${ico(i)}<b>${l}</b></a>`).join('')}</div>
        ${show ? `<span class="kick">Whole universe</span><div class="more-grid">${SECTIONS.universe().slice(0, 6).map(([l, h, i]) => `<a href="${h || '#'}"${h ? '' : ' data-soon'}>${ico(i)}<b>${l}</b></a>`).join('')}</div>` : ''}
      </div>
    </dialog>`;
  $('#more-btn').onclick = () => $('#more').showModal();
  const cur = $('.switch [aria-current]');
  if (cur) { const sw = $('.switch'); sw.scrollLeft = cur.offsetLeft - sw.offsetLeft - sw.clientWidth / 2 + cur.offsetWidth / 2; }
}

/* ── Carousels ── */
const arrows = `<span class="arrows"><button type="button" data-dir="-1" aria-label="Previous">‹</button><button type="button" data-dir="1" aria-label="Next">›</button></span>`;
const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
// Arrows only appear when the row has more than it can show
function rails() {
  $$('.rail').forEach((rail) => {
    const box = rail.closest('section')?.querySelector('.arrows'); if (!box) return;
    const sync = () => {
      box.hidden = rail.scrollWidth <= rail.clientWidth + 2;
      box.children[0].disabled = rail.scrollLeft < 4; box.children[1].disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4;
    };
    [...box.children].forEach((b) => b.onclick = () => rail.scrollBy({ left: b.dataset.dir * rail.clientWidth * .8, behavior: smooth() }));
    rail.onscroll = sync; sync();
  });
}
addEventListener('resize', rails);

/* ── Toast ── */
let toastTimer;
function toast(html) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.innerHTML = html; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 5000);
}
document.addEventListener('click', (e) => {
  const soon = e.target.closest('[data-soon]');
  if (soon) { e.preventDefault(); soon.closest('dialog')?.close(); toast('This screen is not in the prototype yet.'); return; }
  if (e.target.closest('[data-close]') || e.target.matches('dialog')) e.target.closest('dialog').close();
  const version = e.target.closest('[data-version]');
  if (version) location.href = `./${DASH[version.dataset.version]}${location.search}`;
  if (e.target.closest('[data-reset]')) resetStore();
});

/* Close or skip an event, tell the player where the universe goes next */
function settleAndTell(ev, how) {
  const next = settle(ev, how);
  const verb = how === 'skipped' ? 'skipped' : 'recorded';
  const open = !next ? '' : next.kind === 'show' ? ` <a href="${link.dash(next.show.id)}">Open ${esc(next.show.name)} ›</a>` : ` <a href="${link.cal}?day=${next.day}">Open ${esc(next.ple.name)} ›</a>`;
  toast(`${esc(ev.name)} ${verb}.${next ? ` Next: ${esc(next.name)}, ${fmtDay(next.day)}.${open}` : ' The year is complete.'}`);
}
