/* =====================================================================
   Views: Research & SEO lab, Distribution, Video Tracker, Settings
   Includes the interactive tools: title builder, thumbnail scorer,
   description builder, retention doctor, repurpose checklist.
   ===================================================================== */
(function () {
'use strict';
var A = window.YTS, D = A.D, S = A.S;
var esc = A.esc, md = A.md, card = A.card, acc = A.acc, stat = A.stat, pageHd = A.pageHd;
var pct = A.pct, list = A.list, tbl = A.tbl, copyBlock = A.copyBlock, bar = A.bar, pre = A.pre;

function ts(k, def) { return S.toolState[k] === undefined ? def : S.toolState[k]; }
function setTs(k, v) { S.toolState[k] = v; A.save(); }

/* ------------------------------------------------------- bar chart svg */
function barChart(items, opts) {
  opts = opts || {};
  if (!items.length) return A.empty('No data yet');
  var w = 100, h = 42, n = items.length;
  var max = Math.max.apply(null, items.map(function (i) { return i.v; })) || 1;
  var bw = (w / n) * 0.62, gap = (w / n) * 0.38;
  var bars = items.map(function (it, i) {
    var bh = (it.v / max) * (h - 8);
    var x = i * (bw + gap) + gap / 2;
    return '<rect x="' + x.toFixed(2) + '" y="' + (h - bh).toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + Math.max(bh, 0.6).toFixed(2) + '" ' +
      'rx="0.8" fill="url(#bg1)"><title>' + esc(it.l + ': ' + it.v) + '</title></rect>';
  }).join('');
  return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="height:' + (opts.h || 150) + 'px;width:100%">' +
    '<defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="var(--vio)"/><stop offset="100%" stop-color="var(--cy)"/></linearGradient></defs>' +
    bars + '</svg>';
}

/* =============================== SEO LAB ============================== */
A.views['seo'] = function (params) {
  var X = D.seo;
  if (!X) return A.empty('SEO module not loaded');
  var tab = params[0] || ts('seoTab', 'research');
  var body = '';

  if (tab === 'research') {
    body =
      card('How discovery actually works', list(X.philosophy)) + '<div style="height:16px"></div>' +
      '<div class="grid g2">' + (X.demandTypes || []).map(function (t) {
        return card(t.type + ' demand',
          '<p class="mut tiny">' + md(t.howItWorks) + '</p><div class="hr"></div>' +
          '<dl class="kv"><dt>Signals</dt><dd>' + list(t.signals) + '</dd>' +
          '<dt>Formats</dt><dd>' + list(t.bestFormats) + '</dd>' +
          '<dt>Title style</dt><dd>' + md(t.titleStyle) + '</dd>' +
          '<dt>Thumb style</dt><dd>' + md(t.thumbStyle) + '</dd></dl>' +
          '<div class="row" style="margin-top:10px"><span class="pill gr">' + esc(t.payoff) + '</span>' +
          '<span class="pill red">' + esc(t.risk) + '</span></div>');
      }).join('') + '</div><div style="height:16px"></div>' +
      card('The research run - ' + ((X.keywordWorkflow || {}).timebox || ''),
        '<p class="mut tiny" style="margin-bottom:14px">' + md((X.keywordWorkflow || {}).goal || '') + '</p>' +
        ((X.keywordWorkflow || {}).steps || []).map(function (s) {
          return '<div class="row" style="align-items:flex-start;gap:12px;flex-wrap:nowrap;margin-bottom:12px">' +
            '<span class="n" style="margin-top:2px">' + s.n + '</span><div style="flex:1"><b>' + md(s.do) + '</b>' +
            '<p class="mut tiny" style="margin-top:3px">' + md(s.detail) + '</p>' +
            '<div class="tiny" style="margin-top:5px;color:var(--gr)">Output: ' + md(s.output) + '</div></div></div>';
        }).join('')) + '<div style="height:16px"></div>' +
      card('Where to look', tbl(['Source', 'Cost', 'Use it for', 'How', 'Trap'], (X.sources || []).map(function (s) {
        return ['<b>' + esc(s.source) + '</b>', '<span class="pill ' + (s.cost === 'Free' ? 'gr' : s.cost === 'Paid' ? 'red' : 'am') + '">' + esc(s.cost) + '</span>',
          '<span class="tiny">' + md(s.use) + '</span>', '<span class="tiny mut">' + md(s.how) + '</span>', '<span class="tiny dim">' + md(s.trap) + '</span>'];
      }))) + '<div style="height:16px"></div>' +
      card('Kill it before you film it',
        '<p class="mut tiny" style="margin-bottom:12px">' + md((X.validation || {}).intro || '') + '</p>' +
        tbl(['Check', 'Pass', 'Fail'], ((X.validation || {}).checks || []).map(function (c) {
          return ['<b>' + md(c.check) + '</b>', '<span style="color:var(--gr)">' + md(c.pass) + '</span>', '<span style="color:var(--red)">' + md(c.fail) + '</span>'];
        })));
  }

  else if (tab === 'titles') {
    body = titleBuilder(X) + '<div style="height:16px"></div>' +
      card('Title rules', list(X.titleRules)) + '<div style="height:16px"></div>' +
      card('The formula library',
        tbl(['Formula', 'Pattern', 'Example', 'Best for'], (X.titleFormulas || []).map(function (f, i) {
          return ['<b>' + esc(f.name) + '</b><div class="tiny dim">' + esc(f.demand) + '</div>',
            '<code class="mono tiny">' + pre(f.pattern) + '</code>',
            '<span class="tiny">' + esc(f.example) + '</span>' +
            '<button class="btn sm ghost no-print" data-act="useFormula" data-i="' + i + '" style="margin-top:4px">Use</button>',
            '<span class="tiny mut">' + md(f.bestFor) + '</span>'];
        })));
  }

  else if (tab === 'thumbs') {
    body = thumbScorer(X) + '<div style="height:16px"></div>' +
      card('Thumbnail rules', tbl(['Rule', 'Why', 'How to check'], (X.thumbnailRules || []).map(function (r) {
        return ['<b>' + md(r.rule) + '</b>', '<span class="tiny mut">' + md(r.why) + '</span>', '<span class="tiny dim">' + md(r.check) + '</span>'];
      })));
  }

  else if (tab === 'metadata') {
    body = descBuilder(X) + '<div style="height:16px"></div>' +
      card('Chapters', md((X.chapters || {}).when || '') + '<div class="hr"></div>' + list((X.chapters || {}).rules) +
        ((X.chapters || {}).example ? copyBlock(X.chapters.example) : ''));
  }

  else if (tab === 'doctor') {
    body = doctor(X) + '<div style="height:16px"></div>' +
      card('Directional benchmarks',
        '<div class="note warn" style="margin-bottom:14px"><b class="t">Read this first</b>These are rough orientation numbers, not targets. They swing wildly by niche, format and traffic source. Compare a video to <b>your own</b> last ten, not to a stranger.</div>' +
        tbl(['Metric', 'Early channel', 'Healthy', 'Caveat'], (X.benchmarks || []).map(function (b) {
          return ['<b>' + esc(b.metric) + '</b>', '<span class="mono">' + esc(b.earlyChannel) + '</span>', '<span class="mono">' + esc(b.healthy) + '</span>', '<span class="tiny dim">' + md(b.caveat) + '</span>'];
        }))) + '<div style="height:16px"></div>' +
      card('Myths', tbl(['Myth', 'What is actually true'], (X.myths || []).map(function (m) {
        return ['<span style="color:var(--red)">' + md(m.myth) + '</span>', '<b>' + md(m.truth) + '</b>'];
      }))) + '<div style="height:16px"></div>' +
      card('Research cadence', '<div class="grid g3">' +
        ['weekly', 'monthly', 'quarterly'].map(function (k) {
          return '<div class="note"><b class="t">' + k + '</b>' + list((X.cadence || {})[k]) + '</div>';
        }).join('') + '</div>');
  }

  return pageHd('Find the demand, then earn the click', 'Research & SEO Lab', X.intro) +
    '<div class="tabs no-print">' +
      [['research', 'Research'], ['titles', 'Titles'], ['thumbs', 'Thumbnails'], ['metadata', 'Description'], ['doctor', 'Diagnose']].map(function (t) {
        return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-act="seoTab" data-t="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' + body;
};
A.act.seoTab = function (el) { setTs('seoTab', el.getAttribute('data-t')); A.save(true); A.rerender(); };

/* --- tool: title builder ------------------------------------------- */
function slotsOf(pattern) {
  var out = [], m, re = /\[([^\]]+)\]/g;
  while ((m = re.exec(pattern))) if (out.indexOf(m[1]) < 0) out.push(m[1]);
  return out;
}
function titleBuilder(X) {
  var fs = X.titleFormulas || [];
  var i = clampIdx(ts('tfIdx', 0), fs.length);
  var f = fs[i]; if (!f) return '';
  var vals = ts('tfVals', {}) || {};
  var out = f.pattern.replace(/\[([^\]]+)\]/g, function (_, k) { return vals[k] || '[' + k + ']'; });
  var verdict = titleVerdict(out, f.pattern);
  return card('Title builder',
    '<label class="fld" style="margin-bottom:12px"><span>Formula</span><select class="in" data-change="tfPick">' +
      fs.map(function (x, k) { return '<option value="' + k + '"' + (k === i ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') +
    '</select></label>' +
    '<p class="tiny mut" style="margin-bottom:12px">' + md(f.why) + '</p>' +
    '<div class="grid g2" style="margin-bottom:14px">' +
      slotsOf(f.pattern).map(function (s) {
        return '<label class="fld"><span>' + esc(s) + '</span><input class="in" value="' + esc(vals[s] || '') + '" ' +
          'data-input="tfSlot" data-k="' + esc(s) + '" placeholder="' + esc(s.toLowerCase()) + '"></label>';
      }).join('') + '</div>' +
    '<div class="note info"><b class="t">Your title</b>' +
      '<div style="font-size:17px;font-weight:700;letter-spacing:-.02em;margin:6px 0">' + esc(out) + '</div>' +
      '<div class="row"><span class="pill ' + verdict[0] + '">' + verdict[1] + '</span>' +
      '<button class="btn sm no-print" data-act="copy" data-copy="' + esc(out) + '">Copy title</button></div></div>' +
    '<div class="note tip" style="margin-top:12px"><b class="t">Example</b>' + esc(f.example) + '</div>',
    { tools: '<span class="pill vio">' + esc(f.demand || '') + '</span>' });
}
function clampIdx(i, n) { i = parseInt(i, 10) || 0; return n ? Math.max(0, Math.min(n - 1, i)) : 0; }
/* Length only means something once the slots hold real words - scoring the
   raw pattern would just measure the placeholder names. */
function titleVerdict(out, pattern) {
  if (out === pattern) return ['', 'Fill the slots to score the length'];
  var len = out.length;
  return len <= 50 ? ['gr', len + ' chars - fits everywhere']
    : len <= 60 ? ['am', len + ' chars - fine on desktop, may clip on mobile']
    : ['red', len + ' chars - too long, front-load the payoff'];
}
A.act.tfPick = function (el) { setTs('tfIdx', parseInt(el.value, 10)); setTs('tfVals', {}); A.save(true); A.rerender(); };
A.act.tfSlot = function (el) {
  var v = ts('tfVals', {}) || {}; v[el.getAttribute('data-k')] = el.value; setTs('tfVals', v);
  var f = (D.seo.titleFormulas || [])[clampIdx(ts('tfIdx', 0), (D.seo.titleFormulas || []).length)];
  if (!f) return;
  var out = f.pattern.replace(/\[([^\]]+)\]/g, function (_, k) { return v[k] || '[' + k + ']'; });
  var box = el.closest('.card').querySelector('.note.info');
  if (box) {
    var verdict = titleVerdict(out, f.pattern);
    box.innerHTML = '<b class="t">Your title</b><div style="font-size:17px;font-weight:700;letter-spacing:-.02em;margin:6px 0">' + esc(out) + '</div>' +
      '<div class="row"><span class="pill ' + verdict[0] + '">' + verdict[1] + '</span>' +
      '<button class="btn sm no-print" data-act="copy" data-copy="' + esc(out) + '">Copy title</button></div>';
  }
};
A.act.useFormula = function (el) { setTs('tfIdx', parseInt(el.getAttribute('data-i'), 10)); setTs('tfVals', {}); A.save(true); A.rerender(); window.scrollTo(0, 0); };

/* --- tool: thumbnail scorer ---------------------------------------- */
function thumbScorer(X) {
  var items = X.thumbnailScorecard || [];
  var st = ts('thumbScore', {}) || {};
  var max = items.reduce(function (a, i) { return a + (i.weight || 1); }, 0);
  var got = items.reduce(function (a, i) { return a + (st[i.id] ? (i.weight || 1) : 0); }, 0);
  var p = pct(got, max);
  var verdict = p >= 85 ? ['gr', 'Ship it'] : p >= 65 ? ['am', 'Close - fix the misses first'] : ['red', 'Do not publish this thumbnail yet'];
  return card('Thumbnail scorecard',
    '<div class="row" style="gap:20px;margin-bottom:16px">' + A.ring(p, 'score', 96) +
      '<div style="flex:1;min-width:200px"><span class="pill ' + verdict[0] + '" style="font-size:13px;padding:6px 12px">' + verdict[1] + '</span>' +
      '<p class="mut tiny" style="margin-top:8px">Weighted score ' + got + ' of ' + max + '. Tick only what is genuinely true - lying to yourself here costs you a week of views.</p>' +
      '<button class="btn sm no-print" data-act="resetThumb" style="margin-top:10px">Reset for next thumbnail</button></div></div>' +
    items.map(function (i) {
      return '<div class="chk"><input type="checkbox" id="ts_' + esc(i.id) + '"' + (st[i.id] ? ' checked' : '') +
        ' data-change="thumbTick" data-id="' + esc(i.id) + '">' +
        '<label for="ts_' + esc(i.id) + '"><b>' + md(i.criterion) + '</b>' +
        '<div class="tiny dim">' + md(i.pass) + '</div></label>' +
        '<span class="m">x' + (i.weight || 1) + '</span></div>';
    }).join(''));
}
A.act.thumbTick = function (el) {
  var st = ts('thumbScore', {}) || {}; st[el.getAttribute('data-id')] = el.checked; setTs('thumbScore', st);
  A.save(true); var y = window.scrollY; A.rerender(); window.scrollTo(0, y);
};
A.act.resetThumb = function () { setTs('thumbScore', {}); A.save(true); A.rerender(); };

/* --- tool: description builder -------------------------------------- */
function descBuilder(X) {
  var blocks = (X.descriptionTemplate || {}).blocks || [];
  var vals = ts('descVals', {}) || {};
  var out = blocks.map(function (b, i) { return vals[i] != null ? vals[i] : b.text; }).join('\n\n');
  return card('Description builder',
    '<p class="mut tiny" style="margin-bottom:14px">' + md((X.descriptionTemplate || {}).intro || '') + '</p>' +
    blocks.map(function (b, i) {
      return '<label class="fld" style="margin-bottom:14px"><span>' + esc(b.name) + ' - ' + esc(b.purpose) + '</span>' +
        '<textarea class="in" data-input="descBlock" data-i="' + i + '" rows="3">' + esc(vals[i] != null ? vals[i] : b.text) + '</textarea></label>';
    }).join('') +
    '<div class="hr"></div><h4 style="margin-bottom:10px">Assembled description</h4>' + copyBlock(out) +
    '<button class="btn sm ghost no-print" data-act="resetDesc" style="margin-top:10px">Reset to template</button>');
}
A.act.descBlock = function (el) {
  var v = ts('descVals', {}) || {}; v[el.getAttribute('data-i')] = el.value; setTs('descVals', v);
  var pre_ = el.closest('.card').querySelector('pre.code');
  var blocks = (D.seo.descriptionTemplate || {}).blocks || [];
  var out = blocks.map(function (b, i) { return v[i] != null ? v[i] : b.text; }).join('\n\n');
  if (pre_) pre_.innerHTML = A.pre(out);
  var btn = el.closest('.card').querySelector('.cp');
  if (btn) btn.setAttribute('data-copy', out);
};
A.act.resetDesc = function () { setTs('descVals', {}); A.save(true); A.rerender(); };

/* --- tool: retention doctor ----------------------------------------- */
function doctor(X) {
  var items = X.diagnostic || [];
  var sel = ts('dxSel', null);
  var d = items.filter(function (i) { return i.id === sel; })[0];
  return card('Retention doctor',
    '<p class="mut tiny" style="margin-bottom:14px">Pick the pattern that matches your last video. Fix one thing at a time - changing five variables at once teaches you nothing.</p>' +
    '<label class="fld" style="margin-bottom:16px"><span>What happened to your last video?</span>' +
    '<select class="in" data-change="dxPick">' +
      '<option value=""' + (sel ? '' : ' selected') + '>Pick the pattern that matches...</option>' +
      items.map(function (i) {
        return '<option value="' + esc(i.id) + '"' + (sel === i.id ? ' selected' : '') + '>' + esc(i.symptom) + '</option>';
      }).join('') +
    '</select></label>' +
    (d ? '<div class="note info"><b class="t">What it means</b>' + md(d.meaning) + '</div>' +
      '<div class="grid g2" style="margin-top:14px">' +
        '<div class="note tip"><b class="t">Do this</b>' + list(d.do) + '</div>' +
        '<div class="note bad"><b class="t">Do not</b>' + list(d.dont) + '</div>' +
      '</div>' : '<div class="dim tiny">Select a symptom above.</div>'));
}
A.act.dxPick = function (el) { setTs('dxSel', el.value || null); A.save(true); var y = window.scrollY; A.rerender(); window.scrollTo(0, y); };

/* ============================ DISTRIBUTION ============================ */
A.views['distribute'] = function (params) {
  var X = D.distribution;
  if (!X) return A.empty('Distribution module not loaded');
  if (params[0] && (X.platforms || []).some(function (p) { return p.id === params[0]; })) return platformDetail(X, params[0]);
  var tab = ts('distTab', 'focus');
  var body = '';

  if (tab === 'focus') {
    body = card('The focus doctrine', list(X.focusDoctrine)) + '<div style="height:16px"></div>' +
      card('What should my two satellites be?',
        '<p class="mut tiny" style="margin-bottom:12px">' + md((X.picker || {}).intro || '') + '</p>' +
        tbl(['If your channel is', 'Home', 'Satellites', 'Why'], ((X.picker || {}).rules || []).map(function (r) {
          return ['<b>' + md(r.if) + '</b>', '<span class="pill vio">' + esc(r.home) + '</span>',
            (r.satellites || []).map(function (s) { return '<span class="pill cy">' + esc(s) + '</span>'; }).join(' '),
            '<span class="tiny mut">' + md(r.why) + '</span>'];
        }))) + '<div style="height:16px"></div>' +
      card('Antipatterns', tbl(['Do not', 'Why it fails', 'Instead'], (X.antipatterns || []).map(function (a) {
        return ['<span style="color:var(--red)"><b>' + md(a.antipattern) + '</b></span>', '<span class="tiny mut">' + md(a.why) + '</span>', md(a.instead)];
      })));
  }
  else if (tab === 'platforms') {
    body = '<div class="grid g2">' + (X.platforms || []).map(function (p) {
      return '<a class="concept" href="#/distribute/' + esc(p.id) + '" style="display:block">' +
        '<div class="top"><div class="row" style="margin-bottom:8px">' +
          '<span class="pill ' + ({ Home: 'vio', Satellite: 'cy', Owned: 'gr', Optional: '' }[p.role] || '') + '">' + esc(p.role) + '</span>' +
          '<span class="pill ' + ({ High: 'gr', Medium: 'am', Low: 'red' }[p.payoff] || '') + '">' + esc(p.payoff) + ' payoff</span>' +
          '<span class="pill">' + esc(p.timeCost) + '</span></div>' +
        '<h3>' + esc(p.name) + '</h3>' +
        '<p class="mut tiny" style="margin-top:6px">' + md(p.bestFor) + '</p></div>' +
        '<div class="bd"><div class="tiny dim">' + md(p.cadence) + '</div></div></a>';
    }).join('') + '</div>';
  }
  else if (tab === 'repurpose') {
    var R = X.repurpose || {};
    var st = ts('repurpose', {}) || {};
    var done = (R.outputs || []).filter(function (_, i) { return st[i]; }).length;
    body = card('One video into ' + (R.outputs || []).length + ' assets',
      '<p class="mut tiny" style="margin-bottom:8px">' + md(R.intro || '') + '</p>' +
      '<div class="row" style="margin-bottom:14px"><span class="pill vio">Source: ' + esc(R.source || '') + '</span>' +
      '<span class="pill ' + (done === (R.outputs || []).length ? 'gr' : '') + '">' + done + ' / ' + (R.outputs || []).length + ' cut</span>' +
      '<button class="btn sm ghost no-print" data-act="resetRepurpose">Reset for next video</button></div>' +
      (R.outputs || []).map(function (o, i) {
        return '<div class="chk"><input type="checkbox" id="rp' + i + '"' + (st[i] ? ' checked' : '') + ' data-change="repTick" data-i="' + i + '">' +
          '<label for="rp' + i + '"><b>' + esc(o.asset) + '</b> <span class="pill cy">' + esc(o.platform) + '</span> <span class="pill">' + esc(o.time) + '</span>' +
          '<div class="tiny dim" style="margin-top:3px">From: ' + md(o.from) + ' - ' + md(o.how) + '</div>' +
          '<div class="tiny" style="color:var(--gr)">Reuse later: ' + md(o.reuseLater) + '</div></label></div>';
      }).join(''));
  }
  else if (tab === 'grid') {
    body = card('Your posting week', '<div class="grid g3">' + (X.weeklyGrid || []).map(function (g) {
      return '<div class="note"><b class="t">' + esc(g.day) + ' - ' + esc(g.total) + '</b>' +
        (g.actions || []).map(function (a) {
          return '<div style="margin-top:8px"><span class="pill cy">' + esc(a.platform) + '</span> ' +
            '<span class="tiny mono dim">' + esc(a.time) + '</span><div class="tiny">' + md(a.what) + '</div></div>';
        }).join('') + '</div>';
    }).join('') + '</div>') + '<div style="height:16px"></div>' +
      card('Launch day timeline',
        '<p class="mut tiny" style="margin-bottom:14px">' + md((X.launchDay || {}).intro || '') + '</p>' +
        '<div class="tl">' + ((X.launchDay || {}).timeline || []).map(function (t) {
          return '<div class="ev"><span class="w">' + esc(t.when) + '</span><div><b>' + md(t.do) + '</b>' +
            '<div class="tiny mut">' + md(t.why) + '</div></div></div>';
        }).join('') + '</div>') + '<div style="height:16px"></div>' +
      '<div class="grid g2">' +
        card('Cross-promotion without begging', list(X.crossPromo)) +
        card('What to automate', tbl(['Job', 'Approach', 'Caution'], (X.automation || []).map(function (a) {
          return ['<b>' + esc(a.job) + '</b>', md(a.approach), '<span class="tiny dim">' + md(a.caution) + '</span>'];
        }))) +
      '</div>';
  }

  return pageHd('One home, two satellites, zero guilt', 'Distribution & Repurposing', X.intro) +
    '<div class="tabs no-print">' +
      [['focus', 'Focus doctrine'], ['platforms', 'Platforms'], ['repurpose', 'Repurpose matrix'], ['grid', 'Weekly grid & launch']].map(function (t) {
        return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-act="distTab" data-t="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' + body;
};
A.act.distTab = function (el) { setTs('distTab', el.getAttribute('data-t')); A.save(true); A.rerender(); };
A.act.repTick = function (el) {
  var st = ts('repurpose', {}) || {}; st[el.getAttribute('data-i')] = el.checked; setTs('repurpose', st);
  A.save(true); var y = window.scrollY; A.rerender(); window.scrollTo(0, y);
};
A.act.resetRepurpose = function () { setTs('repurpose', {}); A.save(true); A.rerender(); };

function platformDetail(X, id) {
  var p = (X.platforms || []).filter(function (x) { return x.id === id; })[0];
  if (!p) return A.empty('No such platform');
  return '<a class="btn sm ghost no-print" href="#/distribute" style="margin-bottom:14px">All platforms</a>' +
    pageHd(p.role, p.name, p.whyItMatters) +
    '<div class="grid g4" style="margin-bottom:18px">' +
      stat('Cadence', esc(p.cadence)) + stat('Time cost', esc(p.timeCost)) +
      stat('Payoff', esc(p.payoff)) + stat('Role', esc(p.role)) +
    '</div>' +
    '<div class="grid g2" style="align-items:start"><div class="stack">' +
      card('Playbook', list(p.playbook)) +
      card('Hooks that work here', (p.hooks || []).map(function (h) { return copyBlock(h); }).join('')) +
      card('Specs', tbl(['Asset', 'Spec'], (p.specs || []).map(function (s) { return ['<b>' + esc(s.asset) + '</b>', '<span class="mono tiny">' + esc(s.spec) + '</span>']; }))) +
    '</div><div class="stack">' +
      '<div class="note tip"><b class="t">Best for</b>' + md(p.bestFor) + '</div>' +
      '<div class="note bad"><b class="t">Worst for</b>' + md(p.worstFor) + '</div>' +
      card('Pitfalls', list(p.pitfalls)) +
      card('Watch these numbers', list(p.kpis)) +
    '</div></div>';
}

/* ============================== TRACKER =============================== */
A.views['tracker'] = function () {
  var vs = S.videos;
  var pub = vs.filter(function (v) { return v.status === 'published' && v.metrics && v.metrics.views != null; });
  var avg = function (k) {
    var xs = pub.map(function (v) { return parseFloat(v.metrics[k]); }).filter(function (n) { return !isNaN(n); });
    return xs.length ? (xs.reduce(function (a, b) { return a + b; }, 0) / xs.length) : null;
  };
  var fmt = function (n, s) { return n == null ? '-' : (Math.round(n * 10) / 10) + (s || ''); };
  var totalViews = pub.reduce(function (a, v) { return a + (parseFloat(v.metrics.views) || 0); }, 0);

  var head = '<div class="grid g4" style="margin-bottom:18px">' +
    stat('Published', String(pub.length), vs.length + ' total in tracker') +
    stat('Total views', totalViews.toLocaleString(), 'Across logged videos') +
    stat('Avg CTR', fmt(avg('ctr'), '%'), 'Impressions clicked') +
    stat('Avg view duration', fmt(avg('avd'), '%'), 'Share of video watched') +
    '</div>';

  var chart = pub.length > 1 ? card('Views by video (oldest to newest)',
    barChart(pub.slice().reverse().map(function (v) { return { l: v.title, v: parseFloat(v.metrics.views) || 0 }; })) +
    '<div class="tiny dim center" style="margin-top:8px">Hover a bar for the title. What you want to see is the floor rising, not one spike.</div>') : '';

  var rows = vs.map(function (v) {
    var m = v.metrics || {};
    return ['<b>' + esc(v.title) + '</b><div class="tiny dim">' + esc(v.created) + '</div>',
      '<select class="in" style="padding:4px 7px;font-size:12px" data-change="vStatus" data-id="' + esc(v.id) + '">' +
        ['idea', 'production', 'scheduled', 'published'].map(function (s) {
          return '<option' + (v.status === s ? ' selected' : '') + '>' + s + '</option>';
        }).join('') + '</select>',
      num(v.id, 'views', m.views), num(v.id, 'ctr', m.ctr), num(v.id, 'avd', m.avd), num(v.id, 'subs', m.subs),
      '<div class="row" style="flex-wrap:nowrap"><button class="btn sm ghost" data-act="vActivate" data-id="' + esc(v.id) + '" title="Make active in playbook">Run</button>' +
      '<button class="btn sm ghost danger" data-act="vDel" data-id="' + esc(v.id) + '">Del</button></div>'];
  });

  var lessons = pub.length >= 3 ? card('What your own data says', insights(pub)) : '';

  return pageHd('Compare yourself to your own last ten', 'Video Tracker',
    'Log every video and its numbers. After ten entries this becomes more useful than any general advice - including the advice in this app.',
    '<div class="row no-print"><button class="btn pri" data-act="newVideo">Add video</button>' +
    '<button class="btn ghost" data-act="exportCsv">Export CSV</button></div>') +
    head + chart + (chart ? '<div style="height:16px"></div>' : '') +
    (vs.length ? tbl(['Video', 'Status', 'Views', 'CTR %', 'AVD %', 'Subs', ''], rows)
      : A.empty('Nothing logged yet', 'Add your first video, or start one from the [Video Playbook].')) +
    (lessons ? '<div style="height:16px"></div>' + lessons : '');
};
function num(id, k, v) {
  return '<input class="in mono" style="padding:4px 7px;font-size:12px;width:78px" inputmode="decimal" ' +
    'value="' + esc(v == null ? '' : v) + '" data-input="vMetric" data-id="' + esc(id) + '" data-k="' + k + '">';
}
function insights(pub) {
  var byViews = pub.slice().sort(function (a, b) { return (b.metrics.views || 0) - (a.metrics.views || 0); });
  var best = byViews[0], worst = byViews[byViews.length - 1];
  var out = [];
  out.push('<div class="note tip"><b class="t">Best performer</b><b>' + esc(best.title) + '</b> - ' +
    esc(best.metrics.views || 0) + ' views, CTR ' + esc(best.metrics.ctr || '?') + '%, AVD ' + esc(best.metrics.avd || '?') + '%.<br>' +
    'Make the next video adjacent to this one. Same promise, new angle. Do not jump to a different topic because you are bored.</div>');
  out.push('<div class="note bad"><b class="t">Weakest performer</b><b>' + esc(worst.title) + '</b> - ' +
    esc(worst.metrics.views || 0) + ' views. Ask which failed: the packaging (low CTR) or the payoff (low AVD). Do not delete it - re-title and re-thumbnail it in 60 days and watch what happens.</div>');
  var ctrs = pub.map(function (v) { return parseFloat(v.metrics.ctr); }).filter(function (n) { return !isNaN(n); });
  if (ctrs.length >= 3) {
    var recent = ctrs.slice(0, 3).reduce(function (a, b) { return a + b; }, 0) / 3;
    var older = ctrs.slice(3).length ? ctrs.slice(3).reduce(function (a, b) { return a + b; }, 0) / ctrs.slice(3).length : recent;
    out.push('<div class="note info"><b class="t">Packaging trend</b>Recent 3 videos average ' + (Math.round(recent * 10) / 10) +
      '% CTR versus ' + (Math.round(older * 10) / 10) + '% before. ' +
      (recent >= older ? 'Your packaging is improving - keep the current title and thumbnail system and stop redesigning it.' :
        'Your packaging has slipped. Go back to the three videos with your best CTR and copy their structure exactly for the next one.') + '</div>');
  }
  return '<div class="stack">' + out.join('') + '</div>';
}
A.act.vMetric = function (el) {
  var v = S.videos.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
  if (!v) return;
  v.metrics = v.metrics || {};
  var val = el.value.replace(/[^0-9.]/g, '');
  v.metrics[el.getAttribute('data-k')] = val === '' ? null : parseFloat(val);
  A.save();
};
A.act.vStatus = function (el) {
  var v = S.videos.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
  if (!v) return;
  v.status = el.value;
  if (v.status === 'published' && !v.published) v.published = A.today();
  A.save(true); A.rerender();
};
A.act.vDel = function (el) {
  var id = el.getAttribute('data-id');
  S.videos = S.videos.filter(function (x) { return x.id !== id; });
  if (S.toolState.activeVideo === id) S.toolState.activeVideo = null;
  A.save(true); A.rerender(); A.toast('Deleted');
};
A.act.vActivate = function (el) { S.toolState.activeVideo = el.getAttribute('data-id'); A.save(true); location.hash = '#/video'; };
A.act.exportCsv = function () {
  var head = ['title', 'status', 'created', 'published', 'views', 'ctr', 'avd', 'subs'];
  var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
  var rows = S.videos.map(function (v) {
    var m = v.metrics || {};
    return [v.title, v.status, v.created, v.published, m.views, m.ctr, m.avd, m.subs].map(q).join(',');
  });
  A.download('video-tracker.csv', head.join(',') + '\n' + rows.join('\n'), 'text/csv');
  A.toast('CSV downloaded');
};

/* ============================== SETTINGS ============================== */
A.views['settings'] = function () {
  var p = A.planProgress();
  return pageHd('Your copy, your data', 'Settings',
    'Everything lives in this browser. Nothing is uploaded anywhere - there is no server. Export a backup before switching machines or clearing site data.') +
    '<div class="grid g2" style="align-items:start"><div class="stack">' +
      card('Start date',
        '<p class="mut tiny" style="margin-bottom:10px">Day 1 of the plan. Changing this only shifts which day the app calls "today" - your ticks stay attached to their day numbers.</p>' +
        '<label class="fld"><span>Day 1</span><input class="in" type="date" value="' + esc(S.startDate) + '" data-change="setStart"></label>' +
        '<p class="tiny dim" style="margin-top:8px">Day 1 is always a Monday, so whatever you pick snaps back to that week\'s Monday. ' +
        'Today is day ' + A.currentDayNumber() + ' of ' + (A.DAYS.length || 365) + '.</p>') +
      card('Appearance',
        '<div class="seg">' + ['auto', 'dark', 'light'].map(function (t) {
          return '<button class="' + (S.theme === t ? 'on' : '') + '" data-act="setTheme" data-t="' + t + '">' + t + '</button>';
        }).join('') + '</div>') +
      card('Backup and restore',
        '<p class="mut tiny" style="margin-bottom:12px">Progress, notes, tracker entries and tool state.</p>' +
        '<div class="row"><button class="btn" data-act="exportJson">Export backup</button>' +
        '<label class="btn" style="cursor:pointer">Import backup<input type="file" accept="application/json" hidden data-change="importJson"></label></div>') +
      card('Danger zone',
        '<p class="mut tiny" style="margin-bottom:12px">Wipes every tick, note and tracker row on this device. The guide content itself is untouched.</p>' +
        '<button class="btn danger" data-act="resetAll">Reset all my progress</button>') +
    '</div><div class="stack">' +
      card('Use it offline',
        '<ol style="padding-left:20px;display:grid;gap:8px">' +
        '<li><b>From disk:</b> open <code class="mono">index.html</code> straight from the folder. Everything works, including saving progress in most browsers.</li>' +
        '<li><b>Installed app:</b> serve the folder over http and use the Install button in the sidebar. A service worker caches the whole app for offline use.</li>' +
        '<li><b>Single file:</b> <code class="mono">dist/yt-studio-os.html</code> is the entire app in one file - copy it to a phone, a USB stick, or email it to yourself.</li>' +
        '<li><b>Paper:</b> every page prints cleanly. Open the 365-day plan, expand all, print to PDF.</li>' +
        '</ol>') +
      card('Your numbers', '<div class="grid g2">' +
        stat('Days ticked', String(p.done)) + stat('Notes written', String(Object.keys(S.notes).filter(function (k) { return S.notes[k]; }).length)) +
        stat('Videos logged', String(S.videos.length)) + stat('Streak', String(A.streak())) + '</div>') +
      card('About',
        '<p class="mut tiny">YT Studio OS is a static, dependency-free web app. No trackers, no analytics, no network calls. Content is authored as JSON in <code class="mono">/content</code> and compiled to <code class="mono">assets/data/bundle.js</code>.</p>' +
        '<div class="hr"></div>' +
        '<p class="tiny dim">Platform mechanics change. Treat every number here as directional and verify current limits and specs on the platform itself before you rely on them.</p>' +
        '<div class="row" style="margin-top:12px"><a class="btn sm" href="#/print">Print the whole guide</a>' +
        '<button class="btn sm ghost" data-act="print">Print this page</button></div>') +
    '</div></div>';
};
A.act.setStart = function (el) { if (el.value) { S.startDate = A.mondayOf(el.value); A.save(true); A.rerender(); } };
A.act.setTheme = function (el) {
  S.theme = el.getAttribute('data-t'); A.save(true);
  var t = S.theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  A.rerender();
};
A.act.exportJson = function () {
  A.download('yt-studio-os-backup-' + A.today() + '.json', JSON.stringify(S, null, 2));
  A.toast('Backup downloaded');
};
A.act.importJson = function (el) {
  var f = el.files && el.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    try {
      var d = JSON.parse(r.result);
      if (!d || typeof d !== 'object') throw new Error('not an object');
      Object.keys(d).forEach(function (k) { S[k] = d[k]; });
      A.save(true); A.rerender(); A.toast('Backup restored');
    } catch (e) { A.toast('That file is not a valid backup'); }
  };
  r.readAsText(f);
};
A.act.resetAll = function () {
  A.openModal('Reset everything?',
    '<p class="mut">This clears every ticked day, note, checklist and tracker row stored in this browser. It cannot be undone.</p>' +
    '<div class="row" style="margin-top:16px"><button class="btn danger" data-act="resetAllGo">Yes, wipe it</button>' +
    '<button class="btn ghost" data-act="closeModal">Cancel</button></div>', 460);
};
A.act.resetAllGo = function () {
  try { localStorage.removeItem('yts.v1'); } catch (e) {}
  location.reload();
};

/* ========================= WHOLE-GUIDE PRINT ========================== */
/* One long document with every module, for printing or saving as a PDF.
   Deliberately plain: no cards, no tabs, no interactivity. */
A.views['print'] = function () {
  var out = [];
  var h = function (t, lvl) { return '<h' + lvl + ' style="margin:22px 0 10px">' + esc(t) + '</h' + lvl + '>'; };
  var para = function (t) { return t ? '<p class="mut" style="margin-bottom:10px">' + md(t) + '</p>' : ''; };

  out.push('<div class="row no-print" style="margin-bottom:18px">' +
    '<button class="btn pri" data-act="print">Print / save as PDF</button>' +
    '<a class="btn ghost" href="#/settings">Back</a>' +
    '<span class="tiny dim">Everything below prints as one document. Expect 80+ pages.</span></div>');
  out.push('<h1 style="font-size:32px">YT Studio OS - the complete guide</h1>');
  out.push('<p class="lede">A per-video production playbook, five channel concepts, research and packaging, distribution, gear, templates, and a 365-day plan. Numbers are directional; verify platform specifics before relying on them.</p>');

  var pb = D.playbook;
  if (pb) {
    out.push(h('Part 1 - The Video Playbook', 2));
    out.push(para(pb.intro));
    (pb.principles || []).length && out.push(list(pb.principles));
    (pb.stages || []).forEach(function (s) {
      out.push(h(s.n + '. ' + s.name, 3));
      out.push(para(s.goal + ' (' + s.timebox + ')'));
      out.push('<ol style="padding-left:20px;display:grid;gap:6px">' + (s.steps || []).map(function (st) {
        return '<li><b>' + md(st.do) + '</b> <span class="tiny dim">(' + esc(st.time) + ')</span><br>' +
          '<span class="tiny mut">' + md(st.detail) + '</span></li>';
      }).join('') + '</ol>');
      (s.checklist || []).length && out.push('<p class="tiny dim" style="margin-top:8px"><b>Gate</b></p>' + list(s.checklist));
    });
  }

  var co = D.concepts;
  if (co) {
    out.push(h('Part 2 - Five channel concepts', 2));
    (co.concepts || []).forEach(function (c) {
      out.push(h(c.rank + '. ' + c.name + ' - ' + c.tagline, 3));
      out.push(para(c.oneLiner));
      out.push('<p class="tiny mut">' + esc(c.difficulty) + ' difficulty - ' + esc(c.faceOnCamera) + ' on camera - ' +
        esc(c.startupCost) + ' - ' + esc(c.timePerVideo) + ' per video - ' + esc(c.cadence) + '</p>');
      out.push(para(c.whyNow));
      out.push('<p class="tiny dim"><b>First 10 videos</b></p>' + list((c.first10Videos || []).map(function (v) { return v.title; })));
    });
  }

  var X = D.seo;
  if (X) {
    out.push(h('Part 3 - Research, SEO and packaging', 2));
    out.push(list(X.philosophy));
    out.push(h('Title formulas', 3));
    out.push(list((X.titleFormulas || []).map(function (f) { return '**' + f.name + '** - ' + f.pattern + ' (e.g. ' + f.example + ')'; })));
    out.push(h('Thumbnail rules', 3));
    out.push(list((X.thumbnailRules || []).map(function (r) { return '**' + r.rule + '** - ' + r.why; })));
  }

  var dd = D.distribution;
  if (dd) {
    out.push(h('Part 4 - Distribution', 2));
    out.push(list(dd.focusDoctrine));
    (dd.platforms || []).forEach(function (p) {
      out.push(h(p.name + ' (' + p.role + ')', 3));
      out.push(para(p.whyItMatters));
      out.push(list(p.playbook));
    });
  }

  var tk = D.toolkit;
  if (tk) {
    out.push(h('Part 5 - Gear and toolkit', 2));
    out.push(list(tk.buyingLaws));
    (tk.tiers || []).forEach(function (t) {
      out.push(h(t.tier + ' (' + t.budget + ')', 3));
      out.push(list((t.items || []).map(function (i) { return '**' + i.cat + '** - ' + i.pick + ' - ' + i.why; })));
    });
  }

  var tp = D.templates;
  if (tp) {
    out.push(h('Part 6 - Templates', 2));
    (tp.templates || []).forEach(function (t) {
      out.push(h(t.name, 3));
      out.push('<pre class="code">' + A.pre(t.body) + '</pre>');
    });
  }

  out.push(h('Part 7 - The 365-day plan', 2));
  A.PLAN.forEach(function (w) {
    out.push(h('Week ' + w.week + ' - ' + w.theme, 3));
    out.push('<p class="tiny mut">' + md(w.goal || '') + ' <b>Milestone:</b> ' + md(w.milestone || '') + '</p>');
    out.push('<table class="tbl" style="min-width:0"><tbody>' + (w.days || []).map(function (d) {
      return '<tr><td style="width:52px" class="mono">' + d.day + '<br><span class="tiny dim">' + esc(d.dow) + '</span></td>' +
        '<td><b>' + esc(d.title) + '</b> <span class="tiny dim">' + esc(d.focus) + ' - ' + d.minutes + 'm</span>' +
        '<ul style="margin:4px 0 0 16px" class="tiny mut">' +
        (d.tasks || []).map(function (t) { return '<li>' + md(t.t) + ' (' + t.m + 'm)</li>'; }).join('') + '</ul>' +
        '<div class="tiny" style="color:var(--gr)">Deliverable: ' + md(d.deliverable || '') + '</div></td></tr>';
    }).join('') + '</tbody></table>');
  });

  return out.join('');
};

})();
