/* =====================================================================
   Views: Dashboard, 365-Day Plan, Today, Day detail
   ===================================================================== */
(function () {
'use strict';
var A = window.YTS, D = A.D, S = A.S;
var esc = A.esc, md = A.md, card = A.card, stat = A.stat, pageHd = A.pageHd, ring = A.ring, bar = A.bar;
var pct = A.pct, hrs = A.hrs, list = A.list;

function phaseOf(week) {
  var ps = (D.meta && D.meta.phases) || [];
  for (var i = 0; i < ps.length; i++) if (week >= ps[i].from && week <= ps[i].to) return ps[i];
  return ps[0] || { id: 'Foundation', label: 'Foundation', sub: '' };
}
var PHASE_COLOR = { Foundation: 'var(--cy)', Traction: 'var(--vio)', Scale: 'var(--am)', Monetize: 'var(--gr)' };
A.phaseOf = phaseOf; A.PHASE_COLOR = PHASE_COLOR;

function dayMeta(d) {
  return '<div class="meta">' +
    '<span class="pill">' + A.focusDot(d.focus) + esc(d.focus) + '</span>' +
    '<span class="tiny dim mono">' + esc(hrs(d.minutes)) + '</span>' +
    (d.platform || []).filter(function (p) { return p.p && p.p !== 'none'; }).slice(0, 3).map(function (p) {
      return '<span class="pill tiny">' + esc(p.p) + '</span>';
    }).join('') + '</div>';
}

function dayRow(d) {
  var done = A.dayDone(d.day);
  return '<a class="day-row' + (done ? ' done' : '') + '" href="#/day/' + d.day + '">' +
    '<span class="dn"><b>' + d.day + '</b><s>' + esc(d.dow) + '</s></span>' +
    '<span class="dt"><b>' + esc(d.title) + '</b>' + dayMeta(d) + '</span>' +
    '<span class="tick" data-act="toggleDay" data-day="' + d.day + '" title="Mark day complete" role="button">' +
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>' +
    '</span></a>';
}
A.dayRow = dayRow;

/* ============================== DASHBOARD ============================== */
A.views[''] = function () {
  var n = A.currentDayNumber();
  var d = A.DAY_BY_N[n];
  var p = A.planProgress();
  var w = d ? d._week : A.PLAN[0];
  var ph = phaseOf(w ? w.week : 1);
  var st = A.streak();
  var minutesDone = A.DAYS.filter(function (x) { return A.dayDone(x.day); })
    .reduce(function (a, x) { return a + (x.minutes || 0); }, 0);
  var published = S.videos.filter(function (v) { return v.status === 'published'; }).length;

  var concept = (D.concepts && D.concepts.concepts || []).filter(function (c) { return c.id === S.concept; })[0];

  var hero =
    '<section class="card" style="background:linear-gradient(135deg,color-mix(in srgb,var(--vio) 16%,transparent),transparent 58%),var(--surface)">' +
    '<div class="bd"><div class="row" style="gap:24px;align-items:center">' +
      A.ring(p.p, 'of 365', 108) +
      '<div style="flex:1;min-width:240px">' +
        '<div class="eyebrow">' + esc(ph.label) + ' - ' + esc(ph.sub) + '</div>' +
        '<h1 style="font-size:clamp(21px,3vw,29px)">Day ' + n + ': ' + esc(d ? d.title : 'Start here') + '</h1>' +
        '<p class="mut" style="margin-top:6px">Week ' + (w ? w.week : 1) + ' - ' + esc(w ? w.theme : '') + '</p>' +
        '<div class="row" style="margin-top:14px">' +
          '<a class="btn pri" href="#/day/' + n + '">Open today</a>' +
          '<a class="btn" href="#/video">Start a new video</a>' +
          '<a class="btn ghost" href="#/plan">Full plan</a>' +
        '</div>' +
      '</div>' +
      '<div class="stack" style="min-width:150px">' +
        stat('Streak', st + '<span class="dim" style="font-size:14px"> days</span>', st > 2 ? 'Keep it alive' : 'Tick a day to start') +
      '</div>' +
    '</div></div></section>';

  var stats = '<div class="grid g4">' +
    stat('Days complete', p.done + '<span class="dim" style="font-size:15px">/' + p.total + '</span>', p.p + '% of the year') +
    stat('Time invested', esc(hrs(minutesDone)), 'Logged from completed days') +
    stat('Videos published', String(published), S.videos.length + ' in the tracker') +
    stat('Phase', esc(ph.label), 'Weeks ' + ph.from + '-' + ph.to) +
    '</div>';

  var todayCard = d ? card('Today: ' + d.title, taskList(d) +
    '<div class="hr"></div>' +
    '<div class="note info"><b class="t">The lever</b>' + md(d.lever || '') + '</div>' +
    '<div class="row" style="margin-top:12px"><a class="btn sm" href="#/day/' + n + '">Open day ' + n + '</a>' +
    '<button class="btn sm ' + (A.dayDone(n) ? '' : 'pri') + '" data-act="toggleDay" data-day="' + n + '">' +
    (A.dayDone(n) ? 'Mark not done' : 'Mark day complete') + '</button></div>',
    { tools: '<span class="pill vio">' + esc(hrs(d.minutes)) + '</span>' }) : '';

  var weekCard = w ? card('This week - ' + w.theme,
    '<dl class="kv">' +
      '<dt>Goal</dt><dd>' + md(w.goal || '') + '</dd>' +
      '<dt>Milestone</dt><dd>' + md(w.milestone || '') + '</dd>' +
      '<dt>Watch KPI</dt><dd>' + md(w.kpi || '') + '</dd>' +
      (w.watchOut ? '<dt>Watch out</dt><dd>' + md(w.watchOut) + '</dd>' : '') +
    '</dl>' +
    '<div class="hr"></div>' + bar(A.weekProgress(w).p) +
    '<div class="tiny dim" style="margin-top:6px">' + A.weekProgress(w).done + ' of ' + A.weekProgress(w).total + ' days done</div>'
  ) : '';

  var upcoming = A.DAYS.filter(function (x) { return x.day > n && x.day <= n + 6; });
  var next = upcoming.length ? card('Coming up', upcoming.map(dayRow).join('')) : '';

  var conceptCard = concept
    ? card('Your channel concept',
        '<div class="eyebrow">' + esc(concept.tagline) + '</div><h3 style="font-size:18px">' + esc(concept.name) + '</h3>' +
        '<p class="mut" style="margin-top:8px">' + md(concept.oneLiner) + '</p>' +
        '<div class="row" style="margin-top:12px"><a class="btn sm" href="#/concepts/' + esc(concept.id) + '">Open concept</a>' +
        '<button class="btn sm ghost" data-act="clearConcept">Change</button></div>')
    : card('Pick your lane first',
        '<p class="mut">You have not locked a channel concept yet. Everything downstream - research, packaging, gear - gets easier once you do.</p>' +
        '<div class="row" style="margin-top:12px"><a class="btn pri sm" href="#/concepts">See the top 5 concepts</a>' +
        '<a class="btn sm" href="#/concepts#quiz">Take the 60-second chooser</a></div>');

  var quick = card('Jump to a tool',
    '<div class="grid g3">' +
      qlink('film', 'Video Playbook', '12 stages, every video', '#/video') +
      qlink('search', 'Title Formulas', '20 patterns that click', '#/seo') +
      qlink('search', 'Thumbnail Scorer', 'Rate before you publish', '#/seo') +
      qlink('chart', 'Retention Doctor', 'Diagnose CTR and AVD', '#/seo') +
      qlink('share', 'Repurpose Matrix', '1 video into 12 assets', '#/distribute') +
      qlink('doc', 'Templates', 'Scripts, briefs, pitches', '#/templates') +
    '</div>');

  return hero + '<div style="height:16px"></div>' + stats + '<div style="height:16px"></div>' +
    '<div class="grid g2">' + todayCard + weekCard + '</div>' +
    '<div style="height:16px"></div>' +
    '<div class="grid g2">' + conceptCard + quick + '</div>' +
    '<div style="height:16px"></div>' + next;
};

function qlink(ic, t, s, href) {
  return '<a class="stat" href="' + href + '" style="text-decoration:none;display:block">' +
    '<div class="row" style="gap:8px">' + A.icon(ic, 15) + '<b style="font-size:13.5px">' + esc(t) + '</b></div>' +
    '<div class="s" style="margin-top:4px">' + esc(s) + '</div></a>';
}

function taskList(d) {
  return (d.tasks || []).map(function (t, i) {
    var k = d.day + '.' + i;
    return '<div class="chk">' +
      '<input type="checkbox" id="t' + k + '"' + (S.taskDone[k] ? ' checked' : '') +
      ' data-change="toggleTask" data-day="' + d.day + '" data-i="' + i + '">' +
      '<label for="t' + k + '">' + md(t.t) + '</label>' +
      '<span class="m">' + (t.m || 0) + 'm</span></div>';
  }).join('');
}
A.taskList = taskList;

/* ================================ PLAN ================================ */
A.views['plan'] = function (params) {
  var openWeek = null;
  if (params[0] === 'w' && params[1]) openWeek = parseInt(params[1], 10);
  var filter = S.toolState.planPhase || 'all';
  var p = A.planProgress();
  var cur = A.currentDayNumber();

  var phases = (D.meta && D.meta.phases) || [];
  var strip = '<div class="phase-strip">' +
    '<button class="phase-card' + (filter === 'all' ? ' on' : '') + '" data-act="planPhase" data-p="all" style="--c:var(--text-3)">' +
      '<b>All 52 weeks</b><span>' + p.done + ' / ' + p.total + ' days done</span></button>' +
    phases.map(function (ph) {
      var ws = A.PLAN.filter(function (w) { return w.week >= ph.from && w.week <= ph.to; });
      var dn = ws.reduce(function (a, w) { return a + A.weekProgress(w).done; }, 0);
      var dt = ws.reduce(function (a, w) { return a + (w.days || []).length; }, 0);
      return '<button class="phase-card' + (filter === ph.id ? ' on' : '') + '" data-act="planPhase" data-p="' + esc(ph.id) + '" ' +
        'style="--c:' + (PHASE_COLOR[ph.id] || 'var(--vio)') + '">' +
        '<b>' + esc(ph.label) + '</b><span>W' + ph.from + '-' + ph.to + ' - ' + esc(ph.sub) + '</span>' +
        '<div style="margin-top:8px">' + bar(pct(dn, dt)) + '</div></button>';
    }).join('') + '</div>';

  var weeks = A.PLAN.filter(function (w) { return filter === 'all' || w.phase === filter; });

  var body = weeks.map(function (w) {
    var wp = A.weekProgress(w);
    var isCur = (w.days || []).some(function (d) { return d.day === cur; });
    var open = openWeek === w.week || (openWeek === null && isCur);
    return '<details class="week" id="w' + w.week + '"' + (open ? ' open' : '') + '>' +
      '<summary>' +
        '<span class="wn" style="border-color:' + (PHASE_COLOR[w.phase] || 'var(--line)') + '"><b>' + w.week + '</b><s>week</s></span>' +
        '<span class="wt"><b>' + esc(w.theme) + '</b><span>' + esc(w.goal || '') + '</span></span>' +
        (isCur ? '<span class="pill vio">You are here</span>' : '') +
        '<span class="wp">' + bar(wp.p) + '<div class="tiny dim mono center" style="margin-top:4px">' + wp.done + '/' + wp.total + '</div></span>' +
        '<svg class="caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 6l6 6-6 6"/></svg>' +
      '</summary>' +
      '<div class="wbody">' +
        '<div class="grid g2" style="margin:14px 0">' +
          '<div class="note info"><b class="t">Milestone</b>' + md(w.milestone || '') + '</div>' +
          '<div class="note warn"><b class="t">' + (w.watchOut ? 'Watch out' : 'KPI') + '</b>' + md(w.watchOut || w.kpi || '') + '</div>' +
        '</div>' +
        (w.days || []).map(dayRow).join('') +
      '</div></details>';
  }).join('');

  return pageHd('The year, day by day', '365-Day Plan',
    'One page per day for a full year: what to research, film, edit, publish and post. Tick days as you go - progress is saved in this browser.',
    '<div class="stack" style="min-width:170px">' + ring(p.p, 'complete', 96) + '</div>') +
    '<div class="row no-print" style="margin-bottom:14px">' +
      '<a class="btn sm" href="#/day/' + cur + '">Jump to day ' + cur + '</a>' +
      '<button class="btn sm ghost" data-act="expandAll">Expand all</button>' +
      '<button class="btn sm ghost" data-act="collapseAll">Collapse all</button>' +
      '<button class="btn sm ghost" data-act="print">Print / PDF</button>' +
    '</div>' +
    strip + body;
};

/* ================================ TODAY =============================== */
A.views['today'] = function () {
  location.replace('#/day/' + A.currentDayNumber());
  return '<div class="empty">Opening today...</div>';
};

/* ============================== DAY DETAIL ============================ */
A.views['day'] = function (params) {
  var n = parseInt(params[0], 10);
  var d = A.DAY_BY_N[n];
  if (!d) return A.empty('No such day', 'Pick a day between 1 and ' + (A.DAYS.length || 365) + '.');
  var w = d._week, ph = phaseOf(w.week);
  var done = A.dayDone(n);
  var date = A.addDays(S.startDate, n - 1);
  var noteKey = 'd' + n;

  var nav = '<div class="row no-print" style="justify-content:space-between;margin-bottom:16px">' +
    (n > 1 ? '<a class="btn sm" href="#/day/' + (n - 1) + '">Day ' + (n - 1) + '</a>' : '<span></span>') +
    '<a class="btn sm ghost" href="#/plan/w/' + w.week + '">Week ' + w.week + ' overview</a>' +
    (A.DAY_BY_N[n + 1] ? '<a class="btn sm" href="#/day/' + (n + 1) + '">Day ' + (n + 1) + '</a>' : '<span></span>') +
    '</div>';

  var hero = '<div class="day-hero"><div class="bignum">' + n + '</div>' +
    '<div class="eyebrow" style="color:' + (PHASE_COLOR[w.phase] || 'var(--vio)') + '">' +
      esc(ph.label) + ' - Week ' + w.week + ' - ' + esc(d.dow) + '</div>' +
    '<h1 style="font-size:clamp(21px,3.4vw,30px);max-width:24ch">' + esc(d.title) + '</h1>' +
    '<div class="row" style="margin-top:12px">' +
      '<span class="pill vio">' + A.focusDot(d.focus) + esc(d.focus) + '</span>' +
      '<span class="pill">' + esc(hrs(d.minutes)) + '</span>' +
      '<span class="pill">' + esc(A.prettyDate(date)) + '</span>' +
      (done ? '<span class="pill gr">Complete</span>' : '') +
    '</div>' +
    '<p class="mut" style="margin-top:14px;max-width:62ch">' + md(w.theme) + '</p>' +
    '<div class="row no-print" style="margin-top:16px">' +
      '<button class="btn ' + (done ? '' : 'pri') + '" data-act="toggleDay" data-day="' + n + '">' +
        (done ? 'Mark not done' : 'Mark day complete') + '</button>' +
      '<button class="btn ghost" data-act="checkAllTasks" data-day="' + n + '">Tick every task</button>' +
    '</div></div>';

  var tasks = card('Do this today', A.taskList(d) +
    '<div class="tiny dim mono" style="padding:8px 11px 0">Total ' + hrs(d.minutes) + '</div>');

  var plat = (d.platform || []).filter(function (p) { return p.p && p.p !== 'none'; });
  var platCard = plat.length ? card('Post today',
    plat.map(function (p) {
      return '<div class="chk"><span class="pill cy" style="margin-top:1px">' + esc(p.p) + '</span>' +
        '<label style="cursor:default">' + md(p.a) + '</label></div>';
    }).join('')) : '';

  var right =
    '<div class="stack">' +
      '<div class="note tip"><b class="t">Deliverable</b>' + md(d.deliverable || '') + '</div>' +
      '<div class="note info"><b class="t">The lever</b>' + md(d.lever || '') + '</div>' +
      card('Week ' + w.week + ' context',
        '<dl class="kv">' +
          '<dt>Theme</dt><dd>' + md(w.theme) + '</dd>' +
          '<dt>Goal</dt><dd>' + md(w.goal || '') + '</dd>' +
          '<dt>Milestone</dt><dd>' + md(w.milestone || '') + '</dd>' +
          '<dt>KPI</dt><dd>' + md(w.kpi || '') + '</dd>' +
        '</dl>') +
    '</div>';

  var notes = card('Notes for day ' + n,
    '<textarea class="in" data-input="note" data-key="' + noteKey + '" placeholder="What happened? What did you learn? What is blocking you?">' +
      esc(S.notes[noteKey] || '') + '</textarea>', { cls: 'no-print' });

  return nav + hero + '<div style="height:16px"></div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="stack">' + tasks + platCard + notes + '</div>' + right +
    '</div>';
};

/* =============================== ACTIONS ============================== */
A.act.toggleDay = function (el, e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  var n = el.getAttribute('data-day');
  S.dayDone[n] = !S.dayDone[n];
  if (S.dayDone[n]) {
    var d = A.DAY_BY_N[n];
    if (d) (d.tasks || []).forEach(function (_, i) { S.taskDone[n + '.' + i] = true; });
  }
  A.save(true); A.rerender();
};
A.act.toggleTask = function (el) {
  var k = el.getAttribute('data-day') + '.' + el.getAttribute('data-i');
  S.taskDone[k] = el.checked;
  var n = el.getAttribute('data-day');
  var d = A.DAY_BY_N[n];
  if (d) {
    var all = (d.tasks || []).every(function (_, i) { return S.taskDone[n + '.' + i]; });
    if (all && !S.dayDone[n]) { S.dayDone[n] = true; A.toast('Day ' + n + ' complete'); A.save(true); A.rerender(); return; }
  }
  A.save();
};
A.act.checkAllTasks = function (el) {
  var n = el.getAttribute('data-day'), d = A.DAY_BY_N[n];
  (d.tasks || []).forEach(function (_, i) { S.taskDone[n + '.' + i] = true; });
  S.dayDone[n] = true; A.save(true); A.rerender();
};
A.act.note = function (el) { S.notes[el.getAttribute('data-key')] = el.value; A.save(); };
A.act.planPhase = function (el) { S.toolState.planPhase = el.getAttribute('data-p'); A.save(true); A.rerender(); };
A.act.expandAll = function () { document.querySelectorAll('details.week').forEach(function (d) { d.open = true; }); };
A.act.collapseAll = function () { document.querySelectorAll('details.week').forEach(function (d) { d.open = false; }); };
A.act.clearConcept = function () { S.concept = null; A.save(true); location.hash = '#/concepts'; };

A.views['404'] = function () {
  return A.empty('Page not found', 'Try the [Dashboard] or press Ctrl K to search.');
};
})();
