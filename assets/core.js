/* =====================================================================
   YT Studio OS - core: storage, helpers, components, router, shell
   Plain classic script (no modules) so the app runs from file:// too.
   ===================================================================== */
(function () {
'use strict';

var D = window.YTS_DATA || {};
window.YTS = { D: D, views: {}, act: {} };
var A = window.YTS;

/* ---------------------------------------------------------------- utils */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
/* Tiny inline formatter: **bold**, [slot], and line breaks. Input is our own
   authored content, but we escape first regardless. */
function md(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\[([A-Z0-9 _\/-]{2,40})\]/g, '<code class="mono" style="color:var(--vio)">[$1]</code>')
    .replace(/\n/g, '<br>');
}
function pre(s) { return esc(s).replace(/\[([A-Z0-9 _\/-]{2,40})\]/g, '<span style="color:var(--vio)">[$1]</span>'); }
var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };
var pct = function (n, d) { return d ? Math.round((n / d) * 100) : 0; };
function hrs(min) {
  if (!min) return '0m';
  var h = Math.floor(min / 60), m = min % 60;
  return (h ? h + 'h' : '') + (m ? (h ? ' ' : '') + m + 'm' : '');
}
function uid() { return 'v' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }
function iso(d) { return d.toISOString().slice(0, 10); }
function today() { return iso(new Date()); }
function addDays(isoStr, n) {
  var d = new Date(isoStr + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return iso(d);
}
/* Plan day 1 is a Monday and every dow is derived from the day number, so the
   start date has to be a Monday too or the calendar date and the weekday label
   disagree. Snap any chosen date back to that week's Monday. */
function mondayOf(isoStr) {
  var d = new Date(isoStr + 'T12:00:00');
  var back = (d.getDay() + 6) % 7;          // Sun=0 -> 6, Mon=1 -> 0
  d.setDate(d.getDate() - back);
  return iso(d);
}
function daysBetween(a, b) {
  return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
}
function prettyDate(isoStr) {
  var d = new Date(isoStr + 'T12:00:00');
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}
function list(arr, cls) {
  if (!arr || !arr.length) return '';
  return '<ul class="' + (cls || 'ul') + '">' + arr.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ul>';
}

/* ------------------------------------------------------------- storage */
var KEY = 'yts.v1';
var memOnly = false;
var DEFAULTS = {
  v: 1,
  startDate: mondayOf(today()),
  theme: 'auto',
  concept: null,
  home: 'youtube-long',
  satellites: [],
  dayDone: {},      // "12": true
  taskDone: {},     // "12.0": true
  notes: {},        // "d12": "..."
  stageDone: {},    // "<videoId>|<stageId>|<i>": true
  toolState: {},    // scratch state for the interactive tools
  videos: [],
  quiz: null,
  seen: {}
};

function load() {
  var s;
  try {
    s = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) { memOnly = true; }
  if (!s || typeof s !== 'object') s = {};
  for (var k in DEFAULTS) if (!(k in s)) s[k] = (typeof DEFAULTS[k] === 'object' && DEFAULTS[k] !== null)
    ? JSON.parse(JSON.stringify(DEFAULTS[k])) : DEFAULTS[k];
  if (s.startDate) s.startDate = mondayOf(s.startDate);
  return s;
}
var S = load();
A.S = S;

var saveTimer = null;
function save(now) {
  if (saveTimer) clearTimeout(saveTimer);
  var doIt = function () {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { memOnly = true; }
  };
  if (now) doIt(); else saveTimer = setTimeout(doIt, 180);
}
A.save = save;

/* --------------------------------------------------------------- theme */
function applyTheme() {
  var t = S.theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
}

/* --------------------------------------------------------------- toast */
function toast(msg) {
  var box = document.querySelector('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.appendChild(box); }
  var t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  box.appendChild(t);
  setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 1700);
  setTimeout(function () { t.remove(); }, 2050);
}
function copy(text) {
  var done = function () { toast('Copied'); };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done, function () { fallback(); });
  } else fallback();
  function fallback() {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed - select and copy manually'); }
    ta.remove();
  }
}
function download(name, text, type) {
  var blob = new Blob([text], { type: type || 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 400);
}

/* ---------------------------------------------------------- components */
function ring(p, label, size) {
  size = size || 92;
  var r = (size / 2) - 7, c = 2 * Math.PI * r;
  return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px">' +
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--line)" stroke-width="7"/>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="url(#rg)" stroke-width="7" ' +
    'stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - p / 100)) + '" ' +
    'style="transition:stroke-dashoffset .7s cubic-bezier(.2,.8,.2,1)"/>' +
    '<defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0%" stop-color="var(--vio)"/><stop offset="100%" stop-color="var(--cy)"/>' +
    '</linearGradient></defs></svg>' +
    '<div class="lbl"><b>' + p + '%</b><s>' + esc(label || '') + '</s></div></div>';
}
function bar(p) { return '<div class="bar"><i style="width:' + clamp(p, 0, 100) + '%"></i></div>'; }
function stat(k, v, s, cls) {
  /* Values are sometimes a number and sometimes a sentence. Shrink the display
     size as the value gets longer so a long string never renders as a headline. */
  var plain = String(v).replace(/<[^>]*>/g, '');
  var sz = plain.length > 64 ? 'font-size:13.5px;font-weight:600;letter-spacing:0;line-height:1.5'
    : plain.length > 26 ? 'font-size:15.5px;font-weight:650;letter-spacing:-.01em;line-height:1.45'
    : '';
  return '<div class="stat ' + (cls || '') + '"><div class="k">' + esc(k) + '</div>' +
    '<div class="v"' + (sz ? ' style="' + sz + '"' : '') + '>' + v + '</div>' +
    (s ? '<div class="s">' + md(s) + '</div>' : '') + '</div>';
}
function card(title, body, opts) {
  opts = opts || {};
  return '<section class="card ' + (opts.cls || '') + '">' +
    (title ? '<div class="hd"><h3>' + esc(title) + '</h3><div class="sp"></div>' + (opts.tools || '') + '</div>' : '') +
    '<div class="bd">' + body + '</div></section>';
}
function acc(n, title, body, meta, open) {
  return '<details class="acc"' + (open ? ' open' : '') + '>' +
    '<summary>' + (n ? '<span class="n">' + esc(n) + '</span>' : '') +
    '<span class="sp">' + esc(title) + '</span>' + (meta || '') +
    '<svg class="caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 6l6 6-6 6"/></svg>' +
    '</summary><div class="abody">' + body + '</div></details>';
}
function copyBlock(text) {
  return '<div class="copywrap"><pre class="code">' + pre(text) + '</pre>' +
    '<button class="btn sm cp no-print" data-act="copy" data-copy="' + esc(text) + '">Copy</button></div>';
}
function pills(arr, cls) {
  if (!arr || !arr.length) return '';
  return '<div class="row">' + arr.map(function (x) { return '<span class="pill ' + (cls || '') + '">' + esc(x) + '</span>'; }).join('') + '</div>';
}
function tbl(cols, rows) {
  return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
    cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') +
    '</tr></thead><tbody>' +
    rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') +
    '</tbody></table></div>';
}
function pageHd(eyebrow, title, lede, right) {
  return '<header class="page-hd"><div class="row" style="align-items:flex-start">' +
    '<div style="flex:1;min-width:260px">' +
    (eyebrow ? '<div class="eyebrow">' + esc(eyebrow) + '</div>' : '') +
    '<h1>' + esc(title) + '</h1>' +
    (lede ? '<p class="lede">' + md(lede) + '</p>' : '') +
    '</div>' + (right || '') + '</div></header>';
}
function empty(title, sub) {
  return '<div class="empty"><b>' + esc(title) + '</b>' + (sub ? md(sub) : '') + '</div>';
}

/* ------------------------------------------------------------ progress */
var PLAN = D.plan || [];
var DAYS = [];
PLAN.forEach(function (w) { (w.days || []).forEach(function (d) { d._week = w; DAYS.push(d); }); });
DAYS.sort(function (a, b) { return a.day - b.day; });
var DAY_BY_N = {};
DAYS.forEach(function (d) { DAY_BY_N[d.day] = d; });
A.PLAN = PLAN; A.DAYS = DAYS; A.DAY_BY_N = DAY_BY_N;

function dayDone(n) { return !!S.dayDone[n]; }
function planProgress() {
  var done = 0;
  for (var k in S.dayDone) if (S.dayDone[k]) done++;
  return { done: done, total: DAYS.length || 365, p: pct(done, DAYS.length || 365) };
}
function weekProgress(w) {
  var d = (w.days || []).filter(function (x) { return dayDone(x.day); }).length;
  return { done: d, total: (w.days || []).length, p: pct(d, (w.days || []).length) };
}
function currentDayNumber() {
  var n = daysBetween(S.startDate, today()) + 1;
  return clamp(n, 1, DAYS.length || 365);
}
function streak() {
  var n = currentDayNumber(), s = 0;
  for (var i = n; i >= 1; i--) { if (dayDone(i)) s++; else if (i < n) break; }
  return s;
}
A.currentDayNumber = currentDayNumber;
A.planProgress = planProgress;
A.weekProgress = weekProgress;
A.streak = streak;
A.dayDone = dayDone;

var FOCUS_COLOR = {
  Research: 'var(--cy)', Script: 'var(--vio)', Record: 'var(--red)', Edit: 'var(--am)',
  Package: 'var(--pink)', Publish: 'var(--gr)', Distribute: 'var(--cy)', Analyze: 'var(--vio)',
  Build: 'var(--am)', Business: 'var(--gr)', Rest: 'var(--text-3)'
};
A.FOCUS_COLOR = FOCUS_COLOR;
function focusDot(f) { return '<span class="focus-dot" style="background:' + (FOCUS_COLOR[f] || 'var(--text-3)') + '"></span>'; }

/* ------------------------------------------------------------- exports */
A.esc = esc; A.md = md; A.pre = pre; A.pct = pct; A.clamp = clamp; A.hrs = hrs; A.uid = uid;
A.iso = iso; A.today = today; A.addDays = addDays; A.mondayOf = mondayOf; A.daysBetween = daysBetween; A.prettyDate = prettyDate;
A.toast = toast; A.copy = copy; A.download = download;
A.ring = ring; A.bar = bar; A.stat = stat; A.card = card; A.acc = acc; A.copyBlock = copyBlock;
A.pills = pills; A.tbl = tbl; A.pageHd = pageHd; A.empty = empty; A.list = list; A.focusDot = focusDot;

/* --------------------------------------------------------------- icons */
var ICONS = {
  home: 'M3 11l9-8 9 8v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z',
  cal: 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M8 2v4M16 2v4',
  film: 'M4 3h16v18H4zM8 3v18M16 3v18M4 9h4M4 15h4M16 9h4M16 15h4',
  bulb: 'M9 21h6M10 17h4M12 3a6 6 0 0 1 4 10.5V17H8v-3.5A6 6 0 0 1 12 3z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  share: 'M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M12 3v13M8 7l4-4 4 4',
  tool: 'M14.7 6.3a4 4 0 0 1 5 5L9 22l-5-5L14.7 6.3zM3 21l3-3',
  doc: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H1a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 2.6 7a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H7a1.7 1.7 0 0 0 1-1.5V1a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 15 2.6a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V7a1.7 1.7 0 0 0 1.5 1H23a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  x: 'M18 6 6 18M6 6l12 12',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  down: 'M12 3v14M6 11l6 6 6-6M4 21h16'
};
function icon(name, size) {
  var p = ICONS[name] || ICONS.doc;
  return '<svg class="ico" width="' + (size || 17) + '" height="' + (size || 17) + '" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + p + '"/></svg>';
}
A.icon = icon;

/* --------------------------------------------------------------- routes */
var NAV = [
  { g: 'Run the year', items: [
    { id: '', icon: 'home', label: 'Dashboard' },
    { id: 'plan', icon: 'cal', label: '365-Day Plan', tail: function () { return planProgress().done + '/' + (DAYS.length || 365); } },
    { id: 'today', icon: 'bulb', label: 'Today' }
  ]},
  { g: 'Make the video', items: [
    { id: 'video', icon: 'film', label: 'Video Playbook' },
    { id: 'seo', icon: 'search', label: 'Research & SEO' },
    { id: 'distribute', icon: 'share', label: 'Distribution' }
  ]},
  { g: 'Decide & equip', items: [
    { id: 'concepts', icon: 'bulb', label: 'Channel Concepts' },
    { id: 'toolkit', icon: 'tool', label: 'Gear & Toolkit' },
    { id: 'templates', icon: 'doc', label: 'Templates' }
  ]},
  { g: 'Measure', items: [
    { id: 'tracker', icon: 'chart', label: 'Video Tracker', tail: function () { return S.videos.length ? String(S.videos.length) : ''; } },
    { id: 'settings', icon: 'gear', label: 'Settings' }
  ]}
];
A.NAV = NAV;

function parseHash() {
  var h = (location.hash || '#/').replace(/^#\/?/, '');
  var parts = h.split('/').filter(Boolean).map(decodeURIComponent);
  return { route: parts[0] || '', params: parts.slice(1) };
}

function renderNav() {
  var cur = parseHash().route;
  return NAV.map(function (grp) {
    return '<div class="nav-group"><p>' + esc(grp.g) + '</p>' + grp.items.map(function (it) {
      var t = it.tail ? it.tail() : '';
      return '<a href="#/' + it.id + '" class="' + (cur === it.id ? 'on' : '') + '">' +
        icon(it.icon) + '<span>' + esc(it.label) + '</span>' +
        (t ? '<span class="tail">' + esc(t) + '</span>' : '') + '</a>';
    }).join('') + '</div>';
  }).join('');
}

function shell() {
  document.getElementById('app').innerHTML =
    '<aside class="side">' +
      '<div class="brand"><div class="mark">YT</div><div><b>Studio OS</b><span>VR Roomz</span></div></div>' +
      '<nav class="nav" id="nav">' + renderNav() + '</nav>' +
      '<div class="side-foot">' +
        '<button class="btn sm" data-act="theme">' + icon('sun', 14) + '<span id="themeLabel">Theme</span></button>' +
        '<button class="btn sm no-print" id="installBtn" data-act="install" hidden>' + icon('down', 14) + 'Install app</button>' +
        '<div class="tiny dim center" id="offlineNote"></div>' +
      '</div>' +
    '</aside>' +
    '<div class="main">' +
      '<div class="topbar no-print">' +
        '<button class="btn ghost sm mobile-only" data-act="nav">' + icon('menu', 18) + '</button>' +
        '<div class="crumb" id="crumb"></div><div class="sp"></div>' +
        '<button class="searchbtn" data-act="palette">' + icon('search', 15) +
          '<span class="sp">Search everything</span><kbd>Ctrl K</kbd></button>' +
      '</div>' +
      '<main class="view" id="view"></main>' +
    '</div>';
}

var CRUMB = {
  '': 'Dashboard', plan: '365-Day Plan', today: 'Today', day: 'Day', video: 'Video Playbook',
  seo: 'Research & SEO', distribute: 'Distribution', concepts: 'Channel Concepts',
  toolkit: 'Gear & Toolkit', templates: 'Templates', tracker: 'Video Tracker', settings: 'Settings',
  print: 'The complete guide'
};

var lastScroll = {};
function render() {
  var r = parseHash();
  var view = document.getElementById('view');
  var fn = A.views[r.route] || A.views['404'];
  var html;
  try { html = fn(r.params); }
  catch (e) {
    console.error(e);
    html = empty('Something broke rendering this page', 'Error: ' + esc(e.message) + '\n\nTry Settings -> Reset if this persists.');
  }
  view.innerHTML = '<div class="fade">' + html + '</div>';
  document.getElementById('crumb').textContent = CRUMB[r.route] || 'Studio OS';
  document.getElementById('nav').innerHTML = renderNav();
  document.title = (CRUMB[r.route] || 'Studio OS') + ' - YT Studio OS';
  document.body.classList.remove('nav-open');
  if (A.afterRender) A.afterRender(r);
  var key = location.hash;
  if (lastScroll[key] != null && r.route === (A._lastRoute || '')) window.scrollTo(0, lastScroll[key]);
  else window.scrollTo(0, 0);
  A._lastRoute = r.route;
}
A.render = render;
A.rerender = function () { var y = window.scrollY; render(); window.scrollTo(0, y); };

window.addEventListener('hashchange', function () { render(); });

/* ------------------------------------------------------------- palette */
var INDEX = null;
function buildIndex() {
  if (INDEX) return INDEX;
  var ix = [];
  var add = function (t, s, href, kind) { ix.push({ t: t, s: s || '', h: href, k: kind, q: (t + ' ' + (s || '')).toLowerCase() }); };
  NAV.forEach(function (g) { g.items.forEach(function (i) { add(i.label, g.g, '#/' + i.id, 'Page'); }); });
  DAYS.forEach(function (d) {
    add('Day ' + d.day + ' - ' + d.title, 'Week ' + d._week.week + ' - ' + d._week.theme, '#/day/' + d.day, 'Day');
  });
  PLAN.forEach(function (w) { add('Week ' + w.week + ' - ' + w.theme, w.goal, '#/plan/w/' + w.week, 'Week'); });
  (D.playbook && D.playbook.stages || []).forEach(function (s) {
    add(s.name, 'Playbook stage ' + s.n + ' - ' + s.goal, '#/video/' + s.id, 'Stage');
  });
  (D.concepts && D.concepts.concepts || []).forEach(function (c) {
    add(c.name, c.tagline, '#/concepts/' + c.id, 'Concept');
  });
  (D.templates && D.templates.templates || []).forEach(function (t) {
    add(t.name, t.category + ' template - ' + t.when, '#/templates/' + t.id, 'Template');
  });
  (D.distribution && D.distribution.platforms || []).forEach(function (p) {
    add(p.name, 'Platform - ' + p.bestFor, '#/distribute/' + p.id, 'Platform');
  });
  (D.seo && D.seo.titleFormulas || []).forEach(function (f) { add(f.name, 'Title formula - ' + f.pattern, '#/seo', 'Formula'); });
  (D.toolkit && D.toolkit.tiers || []).forEach(function (t) { add(t.tier, 'Gear tier - ' + t.budget, '#/toolkit', 'Gear'); });
  INDEX = ix;
  return ix;
}
var palSel = 0;
function openPalette() {
  var ix = buildIndex();
  var scrim = document.createElement('div');
  scrim.className = 'scrim'; scrim.id = 'pal';
  scrim.innerHTML = '<div class="palette" role="dialog" aria-label="Search">' +
    '<input id="palIn" placeholder="Search days, stages, templates, platforms..." autocomplete="off" spellcheck="false">' +
    '<div class="res" id="palRes"></div>' +
    '<div class="foot"><span><kbd>up</kbd><kbd>down</kbd> navigate</span><span><kbd>enter</kbd> open</span><span><kbd>esc</kbd> close</span></div>' +
    '</div>';
  document.body.appendChild(scrim);
  var input = document.getElementById('palIn');
  var res = document.getElementById('palRes');
  function draw(q) {
    q = (q || '').trim().toLowerCase();
    var out;
    if (!q) out = ix.filter(function (x) { return x.k === 'Page'; });
    else {
      var terms = q.split(/\s+/);
      out = ix.filter(function (x) { return terms.every(function (t) { return x.q.indexOf(t) > -1; }); })
        .sort(function (a, b) { return a.q.indexOf(terms[0]) - b.q.indexOf(terms[0]); })
        .slice(0, 40);
    }
    palSel = 0;
    res.innerHTML = out.length ? out.map(function (x, i) {
      return '<a href="' + x.h + '" data-i="' + i + '" class="' + (i === 0 ? 'sel' : '') + '">' +
        '<span class="pill">' + esc(x.k) + '</span>' +
        '<span style="flex:1;min-width:0"><b>' + esc(x.t) + '</b><span>' + esc((x.s || '').slice(0, 92)) + '</span></span></a>';
    }).join('') : '<div style="padding:22px" class="dim center tiny">No matches</div>';
  }
  draw('');
  input.focus();
  input.addEventListener('input', function () { draw(input.value); });
  scrim.addEventListener('click', function (e) { if (e.target === scrim) closePalette(); });
  scrim.addEventListener('keydown', function (e) {
    var items = res.querySelectorAll('a');
    if (e.key === 'Escape') { closePalette(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      items[palSel] && items[palSel].classList.remove('sel');
      palSel = (palSel + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      items[palSel].classList.add('sel');
      items[palSel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[palSel]) { location.hash = items[palSel].getAttribute('href'); closePalette(); }
    }
  });
}
function closePalette() { var p = document.getElementById('pal'); if (p) p.remove(); }
A.openPalette = openPalette;

/* ---------------------------------------------------------------- modal */
function openModal(title, body, width) {
  closeModal();
  var scrim = document.createElement('div');
  scrim.className = 'scrim'; scrim.id = 'modal';
  scrim.innerHTML = '<div class="modal" style="' + (width ? 'width:min(' + width + 'px,100%)' : '') + '" role="dialog">' +
    '<div class="mh"><h3 style="flex:1">' + esc(title) + '</h3>' +
    '<button class="btn ghost sm" data-act="closeModal">' + icon('x', 16) + '</button></div>' +
    '<div class="mb">' + body + '</div></div>';
  document.body.appendChild(scrim);
  scrim.addEventListener('click', function (e) { if (e.target === scrim) closeModal(); });
}
function closeModal() { var m = document.getElementById('modal'); if (m) m.remove(); }
A.openModal = openModal; A.closeModal = closeModal;

/* -------------------------------------------------------- global events */
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-act]');
  if (!el) return;
  var fn = A.act[el.getAttribute('data-act')];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', function (e) {
  var el = e.target.closest('[data-change]');
  if (!el) return;
  var fn = A.act[el.getAttribute('data-change')];
  if (fn) fn(el, e);
});
document.addEventListener('input', function (e) {
  var el = e.target.closest('[data-input]');
  if (!el) return;
  var fn = A.act[el.getAttribute('data-input')];
  if (fn) fn(el, e);
});
document.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (document.getElementById('pal')) closePalette(); else openPalette();
    return;
  }
  if (e.key === 'Escape') { closePalette(); closeModal(); document.body.classList.remove('nav-open'); }
  if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
    e.preventDefault(); openPalette();
  }
});

A.act.palette = function () { openPalette(); };
A.act.closeModal = function () { closeModal(); };
A.act.nav = function () { document.body.classList.toggle('nav-open'); };
A.act.copy = function (el) { copy(el.getAttribute('data-copy')); };
A.act.theme = function () {
  var order = ['auto', 'dark', 'light'];
  S.theme = order[(order.indexOf(S.theme) + 1) % 3];
  applyTheme(); save(true);
  var l = document.getElementById('themeLabel');
  if (l) l.textContent = 'Theme: ' + S.theme;
  toast('Theme: ' + S.theme);
};
A.act.print = function () { window.print(); };

/* ------------------------------------------------------- PWA / offline */
var deferredPrompt = null;
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault(); deferredPrompt = e;
  var b = document.getElementById('installBtn');
  if (b) b.hidden = false;
});
A.act.install = function () {
  if (!deferredPrompt) { toast('Already installed, or use your browser menu -> Install'); return; }
  deferredPrompt.prompt();
  deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
};
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:') return;         // SW cannot run from disk
  navigator.serviceWorker.register('sw.js').catch(function () { /* offline still works via cache-less load */ });
}

/* ----------------------------------------------------------------- boot */
function boot() {
  applyTheme();
  shell();
  var l = document.getElementById('themeLabel');
  if (l) l.textContent = 'Theme: ' + S.theme;
  var note = document.getElementById('offlineNote');
  if (note) {
    note.textContent = location.protocol === 'file:'
      ? 'Running offline from disk'
      : (memOnly ? 'Progress not saved (storage blocked)' : 'Progress saves in this browser');
  }
  var anyContent = (D.plan && D.plan.length) || D.playbook || D.concepts || D.seo || D.distribution || D.toolkit || D.templates;
  if (!anyContent) {
    document.getElementById('view').innerHTML = empty('Content bundle not loaded',
      'assets/data/bundle.js is missing or empty. Run **node tools/build-data.mjs** from the repo root.');
    return;
  }
  render();
  registerSW();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

})();
