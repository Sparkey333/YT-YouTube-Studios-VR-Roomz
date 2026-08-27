/* =====================================================================
   Views: Video Playbook, Channel Concepts (+chooser), Templates, Toolkit
   ===================================================================== */
(function () {
'use strict';
var A = window.YTS, D = A.D, S = A.S;
var esc = A.esc, md = A.md, card = A.card, acc = A.acc, stat = A.stat, pageHd = A.pageHd;
var pct = A.pct, list = A.list, pills = A.pills, tbl = A.tbl, copyBlock = A.copyBlock, bar = A.bar;

/* ========================== VIDEO PLAYBOOK =========================== */
function activeVideo() {
  var id = S.toolState.activeVideo;
  return S.videos.filter(function (v) { return v.id === id; })[0] || null;
}
function vkey() { var v = activeVideo(); return v ? v.id : 'scratch'; }
function stageChecked(sid, i) { return !!S.stageDone[vkey() + '|' + sid + '|' + i]; }
function stageProgress(st) {
  var c = (st.checklist || []).filter(function (_, i) { return stageChecked(st.id, i); }).length;
  return { done: c, total: (st.checklist || []).length };
}
A.stageProgress = stageProgress;

A.views['video'] = function (params) {
  var pb = D.playbook;
  if (!pb) return A.empty('Playbook not loaded', 'Run **node tools/build-data.mjs**.');
  var stages = pb.stages || [];
  var openId = params[0] || null;
  var v = activeVideo();

  var totals = stages.reduce(function (a, s) {
    var p = stageProgress(s); a.d += p.done; a.t += p.total; return a;
  }, { d: 0, t: 0 });
  var overall = pct(totals.d, totals.t);

  var vidBar =
    '<section class="card no-print" style="margin-bottom:18px"><div class="bd"><div class="row" style="gap:14px">' +
      A.ring(overall, v ? 'this video' : 'scratch', 84) +
      '<div style="flex:1;min-width:220px">' +
        (v
          ? '<div class="eyebrow">Now producing</div><h3 style="font-size:17px">' + esc(v.title || 'Untitled video') + '</h3>' +
            '<p class="tiny dim" style="margin-top:4px">Started ' + esc(A.prettyDate(v.created)) + ' - ' + totals.d + ' of ' + totals.t + ' checks done</p>'
          : '<div class="eyebrow">Scratch mode</div><h3 style="font-size:17px">No video in production</h3>' +
            '<p class="tiny dim" style="margin-top:4px">Start a video run to keep a separate checklist per video and log it in the tracker.</p>') +
      '</div>' +
      '<div class="row">' +
        '<button class="btn pri" data-act="newVideo">Start a new video</button>' +
        (S.videos.length ? '<button class="btn" data-act="switchVideo">Switch</button>' : '') +
        (v ? '<a class="btn ghost" href="#/tracker">Tracker</a>' : '') +
      '</div>' +
    '</div></div></section>';

  var principles = pb.principles && pb.principles.length
    ? card('The laws', '<ol style="padding-left:20px;display:grid;gap:8px">' +
        pb.principles.map(function (p) { return '<li>' + md(p) + '</li>'; }).join('') + '</ol>')
    : '';

  var budget = pb.timeBudget ? '<div class="grid g3" style="margin-bottom:18px">' +
    '<div class="note"><b class="t">Beginner</b>' + md(pb.timeBudget.beginner || '-') + '</div>' +
    '<div class="note tip"><b class="t">Practiced</b>' + md(pb.timeBudget.practiced || '-') + '</div>' +
    '<div class="note info"><b class="t">' + stages.length + ' stages</b>' + md(pb.timeBudget.note || 'Idea to analysis.') + '</div>' +
    '</div>' : '';

  var gatesBy = {};
  (pb.gates || []).forEach(function (g) { (gatesBy[g.after] = gatesBy[g.after] || []).push(g); });

  var body = stages.map(function (s) {
    var p = stageProgress(s);
    var meta = '<span class="pill">' + esc(s.timebox || '') + '</span>' +
      (p.total ? '<span class="pill ' + (p.done === p.total && p.total ? 'gr' : '') + '">' + p.done + '/' + p.total + '</span>' : '');
    var inner =
      '<p class="mut" style="margin-bottom:14px">' + md(s.goal) + '</p>' +
      '<div class="grid g2" style="margin-bottom:16px">' +
        (s.inputs && s.inputs.length ? '<div class="note"><b class="t">You need</b>' + list(s.inputs) + '</div>' : '') +
        (s.outputs && s.outputs.length ? '<div class="note tip"><b class="t">You produce</b>' + list(s.outputs) + '</div>' : '') +
      '</div>' +
      '<h4 style="font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--text-3);margin-bottom:10px">Steps</h4>' +
      '<div class="stack" style="margin-bottom:18px">' +
        (s.steps || []).map(function (st) {
          return '<div class="row" style="align-items:flex-start;gap:12px;flex-wrap:nowrap">' +
            '<span class="n" style="margin-top:2px">' + st.n + '</span>' +
            '<div style="flex:1;min-width:0"><b style="font-size:13.6px">' + md(st.do) + '</b>' +
            '<p class="mut tiny" style="margin-top:3px">' + md(st.detail) + '</p>' +
            '<div class="row" style="margin-top:6px">' +
              (st.time ? '<span class="pill">' + esc(st.time) + '</span>' : '') +
              (st.tool ? '<span class="pill cy">' + esc(st.tool) + '</span>' : '') +
            '</div></div></div>';
        }).join('') +
      '</div>' +
      (s.checklist && s.checklist.length
        ? '<h4 style="font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--text-3);margin-bottom:6px">Gate - tick before moving on</h4>' +
          s.checklist.map(function (c, i) {
            var k = 's_' + s.id + '_' + i;
            return '<div class="chk"><input type="checkbox" id="' + k + '"' + (stageChecked(s.id, i) ? ' checked' : '') +
              ' data-change="toggleStage" data-s="' + esc(s.id) + '" data-i="' + i + '">' +
              '<label for="' + k + '">' + md(c) + '</label></div>';
          }).join('')
        : '') +
      (gatesBy[s.id] ? '<div class="stack" style="margin-top:14px">' + gatesBy[s.id].map(function (g) {
          return '<div class="note bad"><b class="t">Go / no-go</b>' + md(g.question) +
            '<div class="tiny" style="margin-top:6px"><b>Kill it if:</b> ' + md(g.killIf) + '</div></div>';
        }).join('') + '</div>' : '') +
      (s.pitfalls && s.pitfalls.length ? '<div class="hr"></div>' +
        tbl(['Mistake', 'What it costs', 'Fix'], s.pitfalls.map(function (p) {
          return ['<b>' + md(p.mistake) + '</b>', '<span class="mut">' + md(p.cost || '') + '</span>', md(p.fix)];
        })) : '') +
      (s.proTips && s.proTips.length ? '<div class="note tip" style="margin-top:14px"><b class="t">Pro moves</b>' + list(s.proTips) + '</div>' : '');
    return acc(String(s.n), s.name, inner, meta, openId === s.id);
  }).join('');

  var extras = '<div class="grid g2" style="margin-top:18px">' +
    (pb.fastTrack ? card(pb.fastTrack.name || 'Fast track',
      '<p class="mut tiny">' + md(pb.fastTrack.when || '') + '</p>' +
      '<div class="row" style="margin:10px 0"><span class="pill am">' + esc(pb.fastTrack.total || '') + '</span></div>' +
      '<ol style="padding-left:20px;display:grid;gap:7px">' +
      (pb.fastTrack.steps || []).map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ol>') : '') +
    (pb.shortsVariant ? card(pb.shortsVariant.name || 'Shorts variant',
      '<div class="row" style="margin-bottom:10px"><span class="pill pink">' + esc(pb.shortsVariant.total || '') + '</span></div>' +
      list(pb.shortsVariant.differences)) : '') +
    '</div>';

  return pageHd('Every video, every time', 'Video Production Playbook', pb.intro,
    '<div class="row no-print"><button class="btn sm ghost" data-act="print">Print</button>' +
    '<button class="btn sm ghost" data-act="resetStages">Reset checks</button></div>') +
    vidBar + budget + '<div class="grid g2" style="margin-bottom:18px">' + principles + '</div>' + body + extras;
};

A.act.toggleStage = function (el) {
  S.stageDone[vkey() + '|' + el.getAttribute('data-s') + '|' + el.getAttribute('data-i')] = el.checked;
  A.save();
  var lbl = el.closest('.acc');
  if (lbl) { var y = window.scrollY; A.rerender(); window.scrollTo(0, y); }
};
A.act.newVideo = function () {
  A.openModal('Start a new video', '<label class="fld"><span>Working title</span>' +
    '<input class="in" id="nvTitle" placeholder="e.g. I rebuilt my studio in VR for $200"></label>' +
    '<div class="row" style="margin-top:14px"><button class="btn pri" data-act="newVideoGo">Create video run</button>' +
    '<button class="btn ghost" data-act="closeModal">Cancel</button></div>' +
    '<p class="tiny dim" style="margin-top:12px">This creates a fresh 12-stage checklist and an entry in the Video Tracker.</p>', 480);
  setTimeout(function () { var i = document.getElementById('nvTitle'); if (i) i.focus(); }, 40);
};
A.act.newVideoGo = function () {
  var t = (document.getElementById('nvTitle') || {}).value || 'Untitled video';
  var v = { id: A.uid(), title: t, status: 'production', created: A.today(), published: '', metrics: {}, notes: '' };
  S.videos.unshift(v);
  S.toolState.activeVideo = v.id;
  A.save(true); A.closeModal(); A.rerender(); A.toast('Video run started');
};
A.act.switchVideo = function () {
  A.openModal('Switch active video',
    (S.videos.length ? S.videos.map(function (v) {
      return '<div class="chk"><input type="radio" name="av" style="appearance:auto;width:auto"' +
        (S.toolState.activeVideo === v.id ? ' checked' : '') + ' data-change="setActiveVideo" data-id="' + esc(v.id) + '">' +
        '<label>' + esc(v.title) + ' <span class="pill">' + esc(v.status) + '</span></label></div>';
    }).join('') : A.empty('No videos yet')) +
    '<div class="row" style="margin-top:14px"><button class="btn ghost" data-act="scratchMode">Use scratch mode</button></div>', 520);
};
A.act.setActiveVideo = function (el) { S.toolState.activeVideo = el.getAttribute('data-id'); A.save(true); A.closeModal(); A.rerender(); };
A.act.scratchMode = function () { S.toolState.activeVideo = null; A.save(true); A.closeModal(); A.rerender(); };
A.act.resetStages = function () {
  var k = vkey();
  Object.keys(S.stageDone).forEach(function (x) { if (x.indexOf(k + '|') === 0) delete S.stageDone[x]; });
  A.save(true); A.rerender(); A.toast('Checklist reset');
};

/* ============================= CONCEPTS =============================== */
A.views['concepts'] = function (params) {
  var C = D.concepts;
  if (!C) return A.empty('Concepts not loaded', 'Run **node tools/build-data.mjs**.');
  if (params[0]) return conceptDetail(C, params[0]);

  var cards = (C.concepts || []).map(function (c) {
    var chosen = S.concept === c.id;
    return '<article class="concept' + (chosen ? ' on' : '') + '">' +
      '<div class="top"><span class="rank">' + c.rank + '</span>' +
      '<div class="eyebrow">' + esc(c.tagline) + '</div>' +
      '<h3>' + esc(c.name) + '</h3>' +
      '<p class="mut tiny" style="margin-top:8px">' + md(c.oneLiner) + '</p></div>' +
      '<div class="bd">' +
        '<div class="row">' +
          '<span class="pill ' + ({ Low: 'gr', Medium: 'am', High: 'red' }[c.difficulty] || '') + '">' + esc(c.difficulty) + ' difficulty</span>' +
          '<span class="pill">' + esc(c.faceOnCamera) + ' on camera</span>' +
          '<span class="pill cy">' + esc(c.startupCost) + '</span>' +
          '<span class="pill">' + esc(c.timePerVideo) + ' / video</span>' +
        '</div>' +
        '<p class="tiny mut">' + md(c.whyNow) + '</p>' +
        '<div class="row">' +
          '<a class="btn sm pri" href="#/concepts/' + esc(c.id) + '">Open the full plan</a>' +
          '<button class="btn sm' + (chosen ? ' ghost' : '') + '" data-act="pickConcept" data-id="' + esc(c.id) + '">' +
            (chosen ? 'Your pick' : 'Choose this') + '</button>' +
        '</div>' +
      '</div></article>';
  }).join('');

  var criteria = C.howChosen && C.howChosen.length
    ? card('How these five were chosen', '<div class="grid g2">' + C.howChosen.map(function (h) {
        return '<div class="note"><b class="t">' + esc(h.name) + '</b>' + md(h.why) + '</div>';
      }).join('') + '</div>')
    : '';

  return pageHd('Pick a lane you can still love in month nine', 'Top 5 Channel Concepts', C.intro) +
    '<div class="grid g2" style="margin-bottom:20px">' + cards + '</div>' +
    criteria + '<div style="height:18px"></div>' + chooser(C);
};

function chooser(C) {
  var q = (C.chooser && C.chooser.questions) || [];
  if (!q.length) return '';
  var ans = S.quiz || {};
  var answered = Object.keys(ans).length;
  var results = '';
  if (answered === q.length) {
    var scores = {};
    (C.concepts || []).forEach(function (c) { scores[c.id] = 0; });
    q.forEach(function (qq, qi) {
      var opt = qq.options[ans[qi]];
      if (opt && opt.points) for (var k in opt.points) if (k in scores) scores[k] += opt.points[k];
    });
    var ranked = Object.keys(scores).map(function (k) { return { id: k, s: scores[k] }; })
      .sort(function (a, b) { return b.s - a.s; });
    var max = ranked[0].s || 1;
    results = '<div class="hr"></div><h4 style="margin-bottom:12px">Your fit</h4>' +
      ranked.map(function (r) {
        var c = (C.concepts || []).filter(function (x) { return x.id === r.id; })[0] || {};
        return '<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between">' +
          '<b style="font-size:13.6px">' + esc(c.name || r.id) + '</b>' +
          '<span class="mono tiny dim">' + Math.round((r.s / max) * 100) + '%</span></div>' +
          bar(Math.round((r.s / max) * 100)) + '</div>';
      }).join('') +
      '<div class="row" style="margin-top:14px">' +
        '<button class="btn pri sm" data-act="pickConcept" data-id="' + esc(ranked[0].id) + '">Lock in the top match</button>' +
        '<button class="btn ghost sm" data-act="resetQuiz">Retake</button></div>';
  }
  return '<section class="card" id="quiz"><div class="hd"><h3>60-second chooser</h3><div class="sp"></div>' +
    '<span class="pill">' + answered + '/' + q.length + '</span></div><div class="bd">' +
    '<p class="mut tiny" style="margin-bottom:16px">' + md((C.chooser && C.chooser.intro) || '') + '</p>' +
    q.map(function (qq, qi) {
      return '<div style="margin-bottom:18px"><b style="font-size:13.8px;display:block;margin-bottom:8px">' +
        (qi + 1) + '. ' + esc(qq.q) + '</b><div class="row">' +
        qq.options.map(function (o, oi) {
          var on = ans[qi] === oi;
          return '<button class="btn sm' + (on ? ' pri' : '') + '" data-act="quizPick" data-q="' + qi + '" data-o="' + oi + '">' +
            esc(o.label) + '</button>';
        }).join('') + '</div></div>';
    }).join('') + results + '</div></section>';
}

function conceptDetail(C, id) {
  var c = (C.concepts || []).filter(function (x) { return x.id === id; })[0];
  if (!c) return A.empty('No such concept');
  var chosen = S.concept === c.id;
  return '<a class="btn sm ghost no-print" href="#/concepts" style="margin-bottom:14px">All concepts</a>' +
    pageHd('Concept #' + c.rank, c.name, c.oneLiner,
      '<button class="btn ' + (chosen ? '' : 'pri') + '" data-act="pickConcept" data-id="' + esc(c.id) + '">' +
      (chosen ? 'This is your pick' : 'Make this my channel') + '</button>') +
    '<div class="grid g4" style="margin-bottom:18px">' +
      stat('Difficulty', esc(c.difficulty), c.faceOnCamera + ' on camera') +
      stat('Startup cost', esc(c.startupCost), 'Gear and software') +
      stat('Per video', esc(c.timePerVideo), esc(c.cadence)) +
      stat('Audience', esc((c.audience || '').split(',')[0]), 'Who shows up') +
    '</div>' +
    '<div class="grid g2" style="align-items:start">' +
      '<div class="stack">' +
        card('Why this works now', md(c.whyNow) + '<div class="hr"></div>' +
          '<dl class="kv"><dt>Who it is for</dt><dd>' + md(c.whoItsFor) + '</dd>' +
          '<dt>Audience</dt><dd>' + md(c.audience) + '</dd>' +
          '<dt>Moat</dt><dd>' + md(c.moat) + '</dd></dl>') +
        card('Format stack', tbl(['Format', 'Share', 'Note'],
          (c.formatStack || []).map(function (f) { return ['<b>' + esc(f.format) + '</b>', '<span class="mono">' + esc(f.share) + '</span>', md(f.note)]; }))) +
        card('Your first 10 videos', tbl(['#', 'Title', 'Type', 'Why'],
          (c.first10Videos || []).map(function (v, i) {
            return ['<span class="mono dim">' + (i + 1) + '</span>', '<b>' + esc(v.title) + '</b><div class="tiny dim">' + md(v.angle) + '</div>',
              '<span class="pill ' + ({ Search: 'cy', Browse: 'vio', Shorts: 'pink' }[v.type] || '') + '">' + esc(v.type) + '</span>', '<span class="tiny">' + md(v.why) + '</span>'];
          }))) +
        card('Title formulas for this channel', (c.titleFormulas || []).map(function (t) { return copyBlock(t); }).join('')) +
      '</div>' +
      '<div class="stack">' +
        '<div class="note info"><b class="t">Demand profile</b>' +
          '<dl class="kv" style="margin-top:6px"><dt>Search</dt><dd>' + md((c.demandProfile || {}).search || '') + '</dd>' +
          '<dt>Browse</dt><dd>' + md((c.demandProfile || {}).browse || '') + '</dd>' +
          '<dt>Shorts</dt><dd>' + md((c.demandProfile || {}).shorts || '') + '</dd></dl></div>' +
        card('Thumbnail system', md(c.thumbnailSystem)) +
        card('Money', tbl(['Stream', 'Unlock at', 'Realistic'],
          (c.monetization || []).map(function (m) {
            return ['<b>' + esc(m.stream) + '</b><div class="tiny dim">' + md(m.note || '') + '</div>', md(m.unlockAt), '<span class="tiny">' + md(m.realism) + '</span>'];
          }))) +
        card('Risks', (c.risks || []).map(function (r) {
          return '<div class="note bad" style="margin-bottom:8px"><b class="t">' + esc(r.risk) + '</b>' + md(r.mitigation) + '</div>';
        }).join('')) +
        card('Milestones', '<div class="tl">' +
          ['day30', 'day90', 'day365'].map(function (k) {
            return '<div class="ev"><span class="w">' + k.replace('day', 'Day ') + '</span><div>' + md((c.milestones || {})[k] || '') + '</div></div>';
          }).join('') + '</div>') +
        '<div class="note tip"><b class="t">Pick it if</b>' + md(c.pickIf) + '</div>' +
        '<div class="note warn"><b class="t">Skip it if</b>' + md(c.skipIf) + '</div>' +
      '</div>' +
    '</div>';
}

A.act.pickConcept = function (el) {
  S.concept = el.getAttribute('data-id'); A.save(true); A.rerender();
  A.toast('Locked in. The plan is yours to run.');
};
A.act.quizPick = function (el) {
  S.quiz = S.quiz || {};
  S.quiz[el.getAttribute('data-q')] = parseInt(el.getAttribute('data-o'), 10);
  A.save(true); A.rerender();
  var q = document.getElementById('quiz'); if (q) q.scrollIntoView({ block: 'nearest' });
};
A.act.resetQuiz = function () { S.quiz = null; A.save(true); A.rerender(); };

/* ============================= TEMPLATES ============================== */
A.views['templates'] = function (params) {
  var T = D.templates;
  if (!T) return A.empty('Templates not loaded');
  var all = T.templates || [];
  var cats = [];
  all.forEach(function (t) { if (cats.indexOf(t.category) < 0) cats.push(t.category); });
  var cur = params[0] && all.some(function (t) { return t.category === params[0]; }) ? params[0] : (S.toolState.tplCat || 'All');
  var open = params[0] && all.some(function (t) { return t.id === params[0]; }) ? params[0] : null;
  var shown = (cur === 'All' || open) ? all : all.filter(function (t) { return t.category === cur; });

  return pageHd('Steal these', 'Templates & Swipe Files', T.intro,
    '<button class="btn sm ghost no-print" data-act="print">Print all</button>') +
    '<div class="tabs no-print">' +
      '<button class="' + (cur === 'All' ? 'on' : '') + '" data-act="tplCat" data-c="All">All (' + all.length + ')</button>' +
      cats.map(function (c) {
        var n = all.filter(function (t) { return t.category === c; }).length;
        return '<button class="' + (cur === c ? 'on' : '') + '" data-act="tplCat" data-c="' + esc(c) + '">' + esc(c) + ' (' + n + ')</button>';
      }).join('') + '</div>' +
    shown.map(function (t) {
      return acc('', t.name,
        '<div class="row" style="margin-bottom:10px"><span class="pill vio">' + esc(t.category) + '</span>' +
        '<span class="tiny dim">' + md(t.when) + '</span></div>' +
        '<p class="mut tiny" style="margin-bottom:12px">' + md(t.howTo) + '</p>' +
        copyBlock(t.body),
        '<span class="pill">' + esc(t.category) + '</span>', open === t.id);
    }).join('');
};
A.act.tplCat = function (el) { S.toolState.tplCat = el.getAttribute('data-c'); A.save(true); A.rerender(); };

/* ============================== TOOLKIT =============================== */
A.views['toolkit'] = function () {
  var T = D.toolkit;
  if (!T) return A.empty('Toolkit not loaded');
  var tab = S.toolState.tkTab || 'gear';
  var body = '';

  if (tab === 'gear') {
    body = (T.buyingLaws && T.buyingLaws.length ? card('Buying laws', list(T.buyingLaws)) + '<div style="height:16px"></div>' : '') +
      (T.tiers || []).map(function (t) {
        return acc('', t.tier,
          '<div class="row" style="margin-bottom:12px"><span class="pill gr">' + esc(t.budget) + '</span>' +
          '<span class="tiny dim">' + md(t.whoFor) + '</span></div>' +
          tbl(['Category', 'Get', 'Why', 'Cheaper option'], (t.items || []).map(function (i) {
            return ['<span class="pill">' + esc(i.cat) + '</span>', '<b>' + md(i.pick) + '</b>', '<span class="tiny mut">' + md(i.why) + '</span>', '<span class="tiny dim">' + md(i.budgetAlt || '') + '</span>'];
          })) +
          '<div class="note warn" style="margin-top:12px"><b class="t">Upgrade when</b>' + md(t.upgradeWhen) + '</div>',
          '<span class="pill am">' + esc(t.budget) + '</span>');
      }).join('') +
      (T.costLadder ? '<div style="height:16px"></div>' + card('Spend ladder',
        tbl(['Stage', 'Monthly', 'Buy now', 'Wait on'], (T.costLadder || []).map(function (c) {
          return ['<b>' + esc(c.stage) + '</b>', '<span class="mono">' + esc(c.monthly) + '</span>', list(c.buyNow), '<span class="dim">' + list(c.waitOn) + '</span>'];
        }))) : '');
  } else if (tab === 'software') {
    body = (T.software || []).map(function (s) {
      return card(s.cat, tbl(['Tool', 'Cost', 'Runs on', 'Best for', 'Watch out'], (s.options || []).map(function (o) {
        return ['<b>' + esc(o.name) + '</b>', '<span class="mono tiny">' + esc(o.cost) + '</span>', '<span class="tiny dim">' + esc(o.os) + '</span>',
          '<span class="tiny">' + md(o.bestFor) + '</span>', '<span class="tiny dim">' + md(o.watchOut) + '</span>'];
      }))) + '<div style="height:14px"></div>';
    }).join('');
  } else if (tab === 'room') {
    var R = T.room || {};
    body = '<p class="lede" style="margin-bottom:18px">' + md(R.intro || '') + '</p><div class="grid g2">' +
      card('Audio - fix the room first', list(R.audio)) +
      card('Lighting', list(R.lighting)) +
      card('Background', list(R.background)) +
      card('Immersive / 360 capture', list(R.immersive)) +
      '</div>';
  } else if (tab === 'workflow') {
    var W = T.workflow || {};
    body = '<div class="grid g2">' +
      card('File naming', copyBlock(W.naming || '')) +
      card('Folder structure', copyBlock((W.folders || []).join('\n'))) +
      card('Backup - 3-2-1', md(W.backup || '') + '<div class="hr"></div><b class="tiny dim">Archive</b><p>' + md(W.archive || '') + '</p>') +
      card('Storage math', md(W.storageMath || '')) +
      '</div>' +
      (T.aiAssists ? '<div style="height:16px"></div>' + card('Where AI actually saves time',
        tbl(['Job', 'How', 'Caution'], (T.aiAssists || []).map(function (a) {
          return ['<b>' + esc(a.job) + '</b>', md(a.how), '<span class="tiny dim">' + md(a.caution) + '</span>'];
        }))) : '');
  }

  return pageHd('Buy the bottleneck, not the wishlist', 'Gear & Toolkit', T.intro) +
    '<div class="tabs no-print">' +
      [['gear', 'Gear tiers'], ['software', 'Software'], ['room', 'Room & studio'], ['workflow', 'Files & AI']].map(function (t) {
        return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-act="tkTab" data-t="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' + body;
};
A.act.tkTab = function (el) { S.toolState.tkTab = el.getAttribute('data-t'); A.save(true); A.rerender(); };
})();
