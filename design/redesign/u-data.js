/* My Universe prototypes: sample data and the date model.
   Prototype only. Not imported by the app. Match results, reigns and overalls are invented. */
const RAW_ASSETS = 'https://raw.githubusercontent.com/eldeiivid/wwe-mymg-assets/60a70c8407b19fe178e7b4661c17ec1fdd5a1607/';
const RAW_BRAND = 'https://raw.githubusercontent.com/eldeiivid/wwe-mymg-assets/main/';
const RAW_LOGOS = 'https://raw.githubusercontent.com/eldeiivid/Wrestling-Images/2069c06/';
const RAW_PEOPLE = 'https://raw.githubusercontent.com/eldeiivid/Wrestling-Images/5de17dc/WWE/Roster/Active/torso/';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const YEAR_DAYS = 336; // 12 months x 4 weeks x 7 days

/* id | name | gender | alignment | class | overall */
const PEOPLE_BY_SHOW = {
  raw: `gunther|Gunther|m|heel|Fighter|95
sethrollins|Seth Rollins|m|face|Fighter|95
cmpunk|CM Punk|m|face|Specialist|94
bronbreakker|Bron Breakker|m|heel|Bruiser|90
jeyuso|Jey Uso|m|face|Fighter|89
jimmyuso|Jimmy Uso|m|face|Fighter|85
penta|Penta|m|face|Cruiser|87
reymysterio|Rey Mysterio|m|face|Cruiser|87
rusev|Rusev|m|heel|Bruiser|84
finnbalor|Finn Bálor|m|heel|Cruiser|87
jdmcdonagh|JD McDonagh|m|heel|Cruiser|81
sheamus|Sheamus|m|face|Bruiser|85
bronsonreed|Bronson Reed|m|heel|Giant|85
chadgable|Chad Gable|m|heel|Specialist|83
stephanievaquer|Stephanie Vaquer|f|face|Specialist|89
beckylynch|Becky Lynch|f|heel|Fighter|92
rhearipley|Rhea Ripley|f|face|Bruiser|94
iyosky|IYO SKY|f|face|Cruiser|92
bayley|Bayley|f|face|Fighter|87
lyravalkyria|Lyra Valkyria|f|face|Fighter|85
asuka|Asuka|f|heel|Specialist|87
kairisane|Kairi Sane|f|heel|Cruiser|82`,
  smackdown: `codyrhodes|Cody Rhodes|m|face|Fighter|96
drewmcintyre|Drew McIntyre|m|heel|Bruiser|92
randyorton|Randy Orton|m|face|Fighter|92
iljadragunov|Ilja Dragunov|m|face|Fighter|86
jacobfatu|Jacob Fatu|m|face|Bruiser|90
solosikoa|Solo Sikoa|m|heel|Bruiser|86
damianpriest|Damian Priest|m|face|Bruiser|88
aleisterblack|Aleister Black|m|heel|Fighter|84
carmelohayes|Carmelo Hayes|m|face|Cruiser|84
laknight|LA Knight|m|face|Fighter|88
themiz|The Miz|m|heel|Specialist|80
montezford|Montez Ford|m|face|Cruiser|84
angelodawkins|Angelo Dawkins|m|face|Bruiser|82
tiffanystratton|Tiffany Stratton|f|face|Cruiser|89
jadecargill|Jade Cargill|f|heel|Bruiser|88
charlotteflair|Charlotte Flair|f|face|Fighter|92
alexabliss|Alexa Bliss|f|face|Specialist|85
chelseagreen|Chelsea Green|f|heel|Specialist|81
giulia|Giulia|f|heel|Fighter|84
niajax|Nia Jax|f|heel|Giant|85`,
  nxt: `obafemi|Oba Femi|m|face|Giant|86
rickysaints|Ricky Saints|m|heel|Fighter|82
ethanpage|Ethan Page|m|heel|Fighter|80
jevonevans|Je'Von Evans|m|face|Cruiser|80
trickwilliams|Trick Williams|m|heel|Fighter|84
tonydangelo|Tony D'Angelo|m|face|Bruiser|79
hankwalker|Hank Walker|m|face|Bruiser|74
tankledger|Tank Ledger|m|face|Bruiser|74
tavionheights|Tavion Heights|m|face|Specialist|75
mylesborne|Myles Borne|m|face|Fighter|75
jacyjayne|Jacy Jayne|f|heel|Fighter|79
solruca|Sol Ruca|f|face|Cruiser|80
zaria|ZARIA|f|heel|Bruiser|78
kelanijordan|Kelani Jordan|f|face|Cruiser|77
blakemonroe|Blake Monroe|f|heel|Specialist|79
tatumpaxley|Tatum Paxley|f|face|Specialist|76
jaidaparker|Jaida Parker|f|heel|Fighter|77
lolavice|Lola Vice|f|face|Fighter|77`,
  none: `ajstyles|AJ Styles|m|face|Cruiser|89
johncena|John Cena|m|face|Fighter|93
romanreigns|Roman Reigns|m|heel|Bruiser|97
brocklesnar|Brock Lesnar|m|heel|Bruiser|95
kevinowens|Kevin Owens|m|heel|Bruiser|88
samizayn|Sami Zayn|m|face|Fighter|88
omos|Omos|m|heel|Giant|79
bige|Big E|m|face|Bruiser|84
ajlee|AJ Lee|f|face|Cruiser|86
nikkibella|Nikki Bella|f|heel|Fighter|84
biancabelair|Bianca Belair|f|face|Bruiser|91
naomi|Naomi|f|heel|Cruiser|86`,
};

const PEOPLE = {};
for (const [show, rows] of Object.entries(PEOPLE_BY_SHOW)) {
  for (const row of rows.split('\n')) {
    const [id, name, gender, align, cls, ovr] = row.split('|');
    PEOPLE[id] = { id, name, gender, align, cls, ovr: +ovr, show: show === 'none' ? null : show, img: `${RAW_PEOPLE}${id}.webp` };
  }
}

const belt = (f) => `${RAW_ASSETS}titles/${f}.webp`;
const DEFAULT_TITLES = [
  { id: 'r1', show: 'raw', name: 'World Heavyweight Championship', gender: 'm', type: 'Singles', img: belt('raw-male-world'), holders: ['gunther'], since: 55, defenses: 3 },
  { id: 'r2', show: 'raw', name: "Women's World Championship", gender: 'f', type: 'Singles', img: belt('raw-female-world'), holders: ['stephanievaquer'], since: 26, defenses: 4 },
  { id: 'r3', show: 'raw', name: 'Intercontinental Championship', gender: 'm', type: 'Singles', img: belt('raw-male-midcard'), holders: ['bronbreakker'], since: 70, defenses: 1 },
  { id: 'r4', show: 'raw', name: "Women's Intercontinental Championship", gender: 'f', type: 'Singles', img: belt('raw-female-midcard'), holders: ['beckylynch'], since: 42, defenses: 2 },
  { id: 'r5', show: 'raw', name: 'World Tag Team Championship', gender: 'm', type: 'Tag', img: belt('raw-male-tagteam'), holders: ['jeyuso', 'jimmyuso'], since: 84, defenses: 0 },
  { id: 'r6', show: 'raw', name: "Women's Tag Team Championship", gender: 'f', type: 'Tag', img: belt('female-tagteam'), holders: [], since: 0, defenses: 0 },
  { id: 's1', show: 'smackdown', name: 'Undisputed WWE Championship', gender: 'm', type: 'Singles', img: belt('smackdown-male-world'), holders: ['codyrhodes'], since: 4, defenses: 5 },
  { id: 's2', show: 'smackdown', name: "WWE Women's Championship", gender: 'f', type: 'Singles', img: belt('smackdown-female-world'), holders: ['tiffanystratton'], since: 26, defenses: 3 },
  { id: 's3', show: 'smackdown', name: 'United States Championship', gender: 'm', type: 'Singles', img: belt('smackdown-male-midcard'), holders: ['iljadragunov'], since: 60, defenses: 2 },
  { id: 's4', show: 'smackdown', name: "Women's United States Championship", gender: 'f', type: 'Singles', img: belt('smackdown-female-midcard'), holders: ['chelseagreen'], since: 74, defenses: 1 },
  { id: 's5', show: 'smackdown', name: 'WWE Tag Team Championship', gender: 'm', type: 'Tag', img: belt('smackdown-male-tagteam'), holders: ['montezford', 'angelodawkins'], since: 32, defenses: 2 },
  { id: 'n1', show: 'nxt', name: 'NXT Championship', gender: 'm', type: 'Singles', img: belt('nxt-male-world'), holders: ['obafemi'], since: 15, defenses: 4 },
  { id: 'n2', show: 'nxt', name: "NXT Women's Championship", gender: 'f', type: 'Singles', img: belt('nxt-female-world'), holders: ['jacyjayne'], since: 50, defenses: 2 },
  { id: 'n3', show: 'nxt', name: 'NXT North American Championship', gender: 'm', type: 'Singles', img: belt('nxt-male-midcard'), holders: ['ethanpage'], since: 64, defenses: 1 },
  { id: 'n4', show: 'nxt', name: "NXT Women's North American Championship", gender: 'f', type: 'Singles', img: belt('nxt-female-midcard'), holders: ['solruca'], since: 36, defenses: 3 },
  { id: 'n5', show: 'nxt', name: 'NXT Tag Team Championship', gender: 'm', type: 'Tag', img: belt('nxt-male-tagteam'), holders: ['hankwalker', 'tankledger'], since: 78, defenses: 0 },
];

const DEFAULT_SHOWS = [
  { id: 'raw', name: 'Raw', day: 0, color: '#E2231A', logo: `${RAW_BRAND}brand-logo/raw.png`, bg: `${RAW_BRAND}backgrounds/raw-background.jpg`, ring: 'Raw arena, red ropes' },
  { id: 'nxt', name: 'NXT', day: 1, color: '#FFC72C', logo: `${RAW_BRAND}brand-logo/nxt.png`, bg: `${RAW_BRAND}backgrounds/nxt-background.jpg`, ring: 'Performance Center' },
  { id: 'smackdown', name: 'SmackDown', day: 4, color: '#0078FF', logo: `${RAW_BRAND}brand-logo/smackdown.png`, bg: `${RAW_BRAND}backgrounds/smackdown-background.jpg`, ring: 'SmackDown arena, blue ropes' },
];

/* Placeholder calendar. The real WWE 2K26 list is still to be confirmed with the owner.
   at(month, week, day): month 1-12, week 1-4, day 0 = Monday. */
const at = (month, week, day) => (month - 1) * 28 + (week - 1) * 7 + day;
const ple = (id, name, logo, start, nights, shows) => ({ id, name, logo: logo.startsWith('WWE/') ? RAW_LOGOS + logo : logo && `${RAW_BRAND}ple-logos/${logo}.png`, start, nights, shows });
const DEFAULT_PLES = [
  ple('rr', 'Royal Rumble', 'royalrumble', at(1, 4, 5), 1, ['raw', 'smackdown']),
  ple('vd', 'Vengeance Day', '', at(2, 2, 5), 1, ['nxt']),
  ple('ec', 'Elimination Chamber', 'eliminationchamber', at(2, 4, 5), 1, ['raw', 'smackdown']),
  ple('wm', 'WrestleMania', 'wrestlemania', at(4, 3, 5), 2, ['raw', 'smackdown']),
  ple('sd', 'Stand & Deliver', 'standanddeliver', at(4, 3, 5), 1, ['nxt']),
  ple('bl', 'Backlash', 'backlash', at(5, 2, 5), 1, ['raw', 'smackdown']),
  ple('mb', 'Money in the Bank', 'mitb', at(6, 2, 5), 1, ['raw', 'smackdown']),
  ple('gb', 'The Great American Bash', 'WWE/PLE/Logos/greatamericanbash.webp', at(7, 2, 5), 1, ['nxt']),
  ple('ss', 'SummerSlam', 'summerslam', at(8, 1, 5), 2, ['raw', 'smackdown']),
  ple('cc', 'Clash at the Castle', 'clashatthecastle', at(9, 1, 5), 1, ['raw', 'smackdown']),
  ple('cj', 'Crown Jewel', 'crownjewel', at(10, 2, 5), 1, ['raw', 'smackdown']),
  ple('hh', 'Halloween Havoc', '', at(10, 4, 5), 1, ['nxt']),
  ple('sv', 'Survivor Series', 'survivorseries', at(11, 4, 5), 1, ['raw', 'smackdown']),
  ple('dl', 'Deadline', 'WWE/PLE/Logos/nxtdeadline.webp', at(12, 1, 5), 1, ['nxt']),
];

const START_TODAY = at(4, 2, 0); // Monday, April 8

/* What each default show has going on */
const SHOW_CONTENT = {
  raw: {
    main: { a: ['sethrollins'], b: ['gunther'] },
    headline: ['Rollins wants', 'the gold'],
    line: 'Seth Rollins and Gunther meet face to face before WrestleMania.',
    booked: { matches: 3, promos: 2 },
    stories: [
      { type: 'Rivalry', name: 'The Ring General’s reckoning', a: ['sethrollins'], b: ['gunther'], chapters: 5, last: 'Rollins crashes the title celebration', day: at(4, 1, 0) },
      { type: 'Redemption', name: 'Rusev finds his way back', a: ['rusev'], chapters: 3, last: 'Refuses a tainted win over Sheamus', day: at(4, 1, 0) },
      { type: 'Rise to greatness', name: 'Penta: zero fear', a: ['penta'], chapters: 4, last: 'Beats Finn Bálor clean', day: at(3, 4, 0) },
    ],
    tournament: { name: 'King of the Ring', format: 'Elimination', stage: 'Semifinals', note: 'Rey Mysterio vs Bron Breakker can be booked tonight', rounds: [
      ['Semifinals', [['jacobfatu', 'cmpunk', 1], ['reymysterio', 'bronbreakker', -1]]],
      ['Final', [['cmpunk', null, -1]]],
    ] },
    latest: [
      { slot: 'Main event', a: ['jeyuso', 'jimmyuso'], b: ['finnbalor', 'jdmcdonagh'], win: 0, meta: 'World Tag Team title · Tornado tag', stars: 4.5 },
      { slot: 'Opener', a: ['rhearipley'], b: ['asuka'], win: 0, meta: '1 vs 1 · Normal', stars: 4 },
    ],
  },
  smackdown: {
    main: { a: ['codyrhodes'], b: ['drewmcintyre'] },
    headline: ['Finish the', 'fight'],
    line: 'Cody Rhodes answers Drew McIntyre’s challenge for WrestleMania.',
    booked: { matches: 0, promos: 0 },
    stories: [
      { type: 'Rivalry', name: 'The crown and the claymore', a: ['codyrhodes'], b: ['drewmcintyre'], chapters: 6, last: 'McIntyre leaves with the title belt', day: at(4, 1, 4) },
      { type: 'Rivalry', name: 'Tiffany time is up', a: ['tiffanystratton'], b: ['jadecargill'], chapters: 4, last: 'Cargill attacks after the bell', day: at(4, 1, 4) },
      { type: 'Rise to greatness', name: 'Melo don’t miss', a: ['carmelohayes'], chapters: 2, last: 'First win over a former champion', day: at(3, 3, 4) },
    ],
    tournament: { name: 'United States contender series', format: 'Points only', stage: '6 of 10 matches played', note: 'Win 2 · Draw 1 · Loss 0', table: [
      ['carmelohayes', 3, 2, 1, 0], ['damianpriest', 3, 2, 0, 1], ['laknight', 2, 1, 1, 0], ['aleisterblack', 2, 0, 0, 2], ['themiz', 2, 0, 0, 2],
    ] },
    latest: [
      { slot: 'Main event', a: ['randyorton'], b: ['solosikoa'], win: 0, meta: '1 vs 1 · No Holds Barred', stars: 4 },
      { slot: 'Opener', a: ['chelseagreen'], b: ['alexabliss'], win: 0, meta: 'Women’s United States title · Normal', stars: 3.5 },
    ],
  },
  nxt: {
    main: { a: ['obafemi'], b: ['rickysaints'] },
    headline: ['Stand tall', 'or fall'],
    line: 'Oba Femi signs the contract for Stand & Deliver opposite Ricky Saints.',
    booked: { matches: 1, promos: 0 },
    stories: [
      { type: 'Rivalry', name: 'The Ruler and the Absolute', a: ['obafemi'], b: ['rickysaints'], chapters: 4, last: 'Saints pins the champion in a tag match', day: at(4, 1, 1) },
      { type: 'Other', name: 'ZaRuca falls apart', a: ['solruca'], b: ['zaria'], chapters: 7, last: 'ZARIA walks out on her partner', day: at(4, 1, 1) },
    ],
    tournament: null,
    latest: [
      { slot: 'Main event', a: ['jevonevans'], b: ['ethanpage'], win: 1, meta: 'NXT North American title · Normal', stars: 4.5 },
      { slot: 'Opener', a: ['kelanijordan'], b: ['jaidaparker'], win: 0, meta: '1 vs 1 · Normal', stars: 3.5 },
    ],
  },
};

const PLE_CARDS = {
  wm: [
    { show: 'raw', a: ['sethrollins'], b: ['gunther'], meta: 'World Heavyweight title' },
    { show: 'smackdown', a: ['codyrhodes'], b: ['drewmcintyre'], meta: 'Undisputed WWE title' },
    { show: 'smackdown', a: ['tiffanystratton'], b: ['jadecargill'], meta: 'WWE Women’s title' },
  ],
  sd: [
    { show: 'nxt', a: ['obafemi'], b: ['rickysaints'], meta: 'NXT title' },
    { show: 'nxt', a: ['solruca'], b: ['zaria'], meta: 'Women’s North American title' },
  ],
};

/* ── Store: shared by the three prototypes, kept in this browser only ── */
const STORE_KEY = 'wb-universe-prototype-v1';
const freshStore = () => ({
  universe: 'New Era',
  today: START_TODAY,
  shows: structuredClone(DEFAULT_SHOWS),
  titles: structuredClone(DEFAULT_TITLES),
  ples: structuredClone(DEFAULT_PLES),
  moves: {},                                    // wrestler id -> show id or null
  skipped: [`nxt@${at(2, 3, 1)}`, `smackdown@${at(3, 2, 4)}`],
  closed: [],
});
let store;
try { store = JSON.parse(localStorage.getItem(STORE_KEY)) || freshStore(); } catch { store = freshStore(); }
// Logos added after someone already opened the prototype
for (const p of store.ples) if (!p.logo) p.logo = DEFAULT_PLES.find((d) => d.id === p.id)?.logo || '';
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); return true; } catch { return false; }
}
function resetStore() { localStorage.removeItem(STORE_KEY); location.href = location.pathname; }

const showOf = (id) => store.shows.find((s) => s.id === id);
const showIdOf = (person) => (person.id in store.moves ? store.moves[person.id] : person.show);
const rosterOf = (id) => Object.values(PEOPLE).filter((p) => showIdOf(p) === id);

/* ── Dates ── */
const monthOf = (d) => Math.floor(d / 28);
const dayOfMonth = (d) => (d % 28) + 1;
const weekOf = (d) => Math.floor((d % 28) / 7) + 1;
const fmtDay = (d) => `${DAYS[d % 7].slice(0, 3)}, ${MONTHS[monthOf(d)].slice(0, 3)} ${dayOfMonth(d)}`;
const fmtLong = (d) => `${DAYS[d % 7]}, ${MONTHS[monthOf(d)]} ${dayOfMonth(d)}`;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const inDays = (d) => { const n = d - store.today; return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 0 ? `${plural(-n, 'day')} ago` : `In ${n} days`; };

/* Every event of one day: the weekly shows first, then the PLE nights */
function eventsOn(day) {
  const list = store.shows.filter((s) => s.day === day % 7).map((s) => ({ kind: 'show', key: `${s.id}@${day}`, day, show: s, name: s.name }));
  for (const p of store.ples) {
    if (day >= p.start && day < p.start + p.nights) {
      list.push({ kind: 'ple', key: `${p.id}@${day}`, day, ple: p, night: p.nights > 1 ? day - p.start + 1 : 0, name: p.name + (p.nights > 1 ? ` · Night ${day - p.start + 1}` : '') });
    }
  }
  return list;
}
function statusOf(ev) {
  if (store.skipped.includes(ev.key)) return 'skipped';
  if (store.closed.includes(ev.key) || ev.day < START_TODAY) return 'done';
  return 'upcoming';
}
/* Stable invented rating so past shows look recorded */
const ratingOf = (key) => { if (store.results?.[key]) return store.results[key].rating ?? '–'; let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 997; return (3 + (h % 8) * 0.25).toFixed(2).replace(/0$/, ''); };

function nextEvent(filter = () => true) {
  for (let d = store.today; d < YEAR_DAYS; d++) for (const ev of eventsOn(d)) if (statusOf(ev) === 'upcoming' && filter(ev)) return ev;
  return null;
}
function lastDone(showId) {
  for (let d = Math.min(store.today, YEAR_DAYS - 1); d >= 0; d--) for (const ev of eventsOn(d)) if (ev.kind === 'show' && ev.show.id === showId && statusOf(ev) === 'done') return ev;
  return null;
}
const nextPle = (showId) => nextEvent((ev) => ev.kind === 'ple' && ev.ple.shows.includes(showId));

/* The date only moves when the nearest event is closed or skipped */
function settle(ev, how) {
  store.skipped = store.skipped.filter((k) => k !== ev.key);
  store.closed = store.closed.filter((k) => k !== ev.key);
  if (how === 'skipped') store.skipped.push(ev.key);
  if (how === 'done') store.closed.push(ev.key);
  const next = nextEvent();
  if (next) store.today = next.day;
  save();
  return next;
}
