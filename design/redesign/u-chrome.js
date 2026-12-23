/* My Universe prototypes: header, show switcher, tab bar, sheets and shared card pieces.
   Two levels: the switcher picks the level (universe or one show), the second row lists that level's sections. */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const ico = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 010 8M22 21c0-3-2-6-5-7"/>',
  book: '<rect x="3" y="4" width="18" height="17"/><path d="M3 9h18M8 2v4M16 2v4M12 12v6M9 15h6"/>',
  cal: '<rect x="3" y="4" width="18" height="17"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  belt: '<circle cx="12" cy="12" r="5"/><path d="M2 9h5M17 9h5M2 15h5M17 15h5"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  skip: '<path d="M5 5l9 7-9 7zM19 5v14"/>',
  pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  gear: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bracket: '<path d="M4 5h6v14H4M10 12h10"/>',
  story: '<path d="M4 4h12a4 4 0 014 4v12H8a4 4 0 01-4-4zM8 9h8M8 13h6"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4c0 4 2 5 4 5M16 6h4c0 4-2 5-4 5M12 14v4M8 21h8"/>',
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
// Two dashboards are being compared: remember which one the reviewer opened last
const dashFile = () => (sessionStorage.getItem('wb-dash') === 'b' ? 'u-dashboard-b.html' : 'u-dashboard.html');
const link = { dash: (id) => `./${dashFile()}?show=${encodeURIComponent(id)}`, cal: './u-calendar.html', setup: (id) => `./u-show-setup.html?show=${encodeURIComponent(id)}` };
const SECTIONS = {
  universe: () => [
    ['Calendar', link.cal, I.cal], ['Wrestlers', '', I.people], ['Titles', '', I.belt], ['Stories', '', I.story],
    ['Stables', '', I.people], ['Tournaments', '', I.bracket], ['Record Book', '', I.trophy], ['PLE history', '', I.clock],
  ],
  show: (id) => [
    ['Home', link.dash(id), I.home], ['Roster', '', I.people], ['Titles', '', I.belt], ['Booking', '', I.book],
    ['Results', '', I.check], ['History', '', I.clock], ['Setup', link.setup(id), I.gear],
  ],
};
const navLink = ([label, href], current) => `<a href="${href || '#'}"${href ? '' : ' data-soon'}${label === current ? ' aria-current="page"' : ''}>${label}</a>`;

function renderChrome({ show = null, section, preview = false }) {
  setAccent(show);
  const sections = show && !preview ? SECTIONS.show(show.id) : show ? [['New show', '#', I.plus]] : SECTIONS.universe();
  const next = nextEvent();
  const order = [...store.shows].sort((a, b) => a.day - b.day);
  const bookLabel = next ? (next.kind === 'show' ? next.show.name : next.ple.name) : 'the next show';
  $('#chrome').innerHTML = `
    <header class="top">
      <div class="bar">
        <a class="sym" href="${link.cal}" aria-label="${esc(store.universe)} universe"><img src="../../src/assets/brand/symbol-satin-gold.svg" alt="" width="30" height="30"></a>
        <nav class="switch" aria-label="Universe and shows">
          <a class="lv uni" href="${link.cal}"${show ? '' : ' aria-current="true"'}>${ico(I.globe)}<span><b>Universe</b></span></a>
          ${order.map((s) => {
            const ev = nextEvent((e) => e.kind === 'show' && e.show.id === s.id);
            const isNext = next && ev && ev.key === next.key;
            return `<a class="lv" style="--c:${s.color};--c-on:${onColor(s.color)}" href="${link.dash(s.id)}"${show && show.id === s.id ? ' aria-current="true"' : ''}>${showLogo(s)}<small class="${isNext ? 'next' : ''}">${isNext ? 'Up next' : DAYS[s.day].slice(0, 3)}</small></a>`;
          }).join('')}
          <a class="lv add" href="./u-show-setup.html?show=new" aria-label="Add a show"${preview ? ' aria-current="true"' : ''}>${ico(I.plus)}</a>
        </nav>
        <a class="date" href="${link.cal}"><b>${fmtDay(store.today).replace(', ', ',<wbr> ').replace(/ (\d+)$/, '&nbsp;$1')}</b><span>Year 1 · Week ${weekOf(store.today)}</span></a>
      </div>
      <div class="sub-bar">
        <nav class="sections" aria-label="${show ? esc(show.name || 'New show') : 'Universe'} sections">${sections.map((x) => navLink(x, section)).join('')}</nav>
        ${preview ? '' : `<a href="#" data-soon class="btn btn-accent cut-s cta">Book ${esc(show ? show.name : bookLabel)} ›</a>`}
      </div>
    </header>
    <nav class="tabbar" aria-label="Main sections">
      ${sections.slice(0, 2).map(([l, h, i]) => `<a href="${h || '#'}"${h ? '' : ' data-soon'}${l === section ? ' aria-current="page"' : ''}>${ico(i)}${l}</a>`).join('')}
      <a href="#" data-soon class="book"><span class="fab">${ico(I.book)}</span>Book</a>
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
  if (e.target.closest('[data-reset]')) resetStore();
});

/* Close or skip an event, tell the player where the universe goes next */
function settleAndTell(ev, how) {
  const next = settle(ev, how);
  const verb = how === 'skipped' ? 'skipped' : 'recorded';
  const open = !next ? '' : next.kind === 'show' ? ` <a href="${link.dash(next.show.id)}">Open ${esc(next.show.name)} ›</a>` : ` <a href="${link.cal}?day=${next.day}">Open ${esc(next.ple.name)} ›</a>`;
  toast(`${esc(ev.name)} ${verb}.${next ? ` Next: ${esc(next.name)}, ${fmtDay(next.day)}.${open}` : ' The year is complete.'}`);
}
