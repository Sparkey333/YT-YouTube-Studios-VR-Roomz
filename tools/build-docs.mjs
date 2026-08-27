#!/usr/bin/env node
/**
 * build-docs.mjs
 * Renders the JSON content as plain Markdown in /docs, so the whole guide is
 * readable on GitHub (or on a phone, or printed) without opening the app.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const C = join(ROOT, 'content')
const DOCS = join(ROOT, 'docs')
mkdirSync(DOCS, { recursive: true })

const j = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null)
const L = []
const w = (s = '') => L.push(s)
const flush = (file) => {
  writeFileSync(join(DOCS, file), L.join('\n').replace(/\n{3,}/g, '\n\n') + '\n')
  console.log('docs/' + file)
  L.length = 0
}
const ul = (a) => (a || []).forEach((x) => w('- ' + x))
const NOTE = '> Generated from `/content` by `node tools/build-docs.mjs`. Edit the JSON, not this file.\n'

/* ---------------------------------------------------- video playbook */
const pb = j(join(C, 'playbook.json'))
if (pb) {
  w('# The Video Playbook')
  w(); w(NOTE)
  w(pb.intro || ''); w()
  w('## The laws'); w(); ul(pb.principles); w()
  if (pb.timeBudget) {
    w('**Time budget** - beginner: ' + pb.timeBudget.beginner + ' | practiced: ' + pb.timeBudget.practiced)
    w(); w('_' + (pb.timeBudget.note || '') + '_'); w()
  }
  for (const s of pb.stages || []) {
    w(`## ${s.n}. ${s.name}`)
    w(); w(`**Goal:** ${s.goal}  `); w(`**Timebox:** ${s.timebox}`); w()
    if (s.inputs?.length) { w('**You need**'); w(); ul(s.inputs); w() }
    if (s.outputs?.length) { w('**You produce**'); w(); ul(s.outputs); w() }
    w('### Steps'); w()
    for (const st of s.steps || []) {
      w(`${st.n}. **${st.do}** _(${st.time}${st.tool ? ' - ' + st.tool : ''})_`)
      w(`   ${st.detail}`)
    }
    w()
    if (s.checklist?.length) { w('### Gate'); w(); (s.checklist || []).forEach((c) => w('- [ ] ' + c)); w() }
    if (s.pitfalls?.length) {
      w('### Pitfalls'); w()
      w('| Mistake | Cost | Fix |'); w('| --- | --- | --- |')
      s.pitfalls.forEach((p) => w(`| ${p.mistake} | ${p.cost || ''} | ${p.fix} |`))
      w()
    }
    if (s.proTips?.length) { w('### Pro moves'); w(); ul(s.proTips); w() }
    const gates = (pb.gates || []).filter((g) => g.after === s.id)
    gates.forEach((g) => { w(`> **Go / no-go:** ${g.question}  `); w(`> Kill it if: ${g.killIf}`); w() })
  }
  if (pb.fastTrack) {
    w('## ' + (pb.fastTrack.name || 'Fast track') + ' (' + (pb.fastTrack.total || '') + ')')
    w(); w(pb.fastTrack.when || ''); w(); (pb.fastTrack.steps || []).forEach((x, i) => w(`${i + 1}. ${x}`)); w()
  }
  if (pb.shortsVariant) {
    w('## ' + (pb.shortsVariant.name || 'Shorts variant') + ' (' + (pb.shortsVariant.total || '') + ')')
    w(); ul(pb.shortsVariant.differences); w()
  }
  flush('VIDEO-PLAYBOOK.md')
}

/* -------------------------------------------------------- concepts */
const co = j(join(C, 'concepts.json'))
if (co) {
  w('# Top 5 Channel Concepts'); w(); w(NOTE); w(co.intro || ''); w()
  w('## How these were chosen'); w()
  ;(co.howChosen || []).forEach((h) => w(`- **${h.name}** - ${h.why}`))
  w()
  for (const c of co.concepts || []) {
    w(`## ${c.rank}. ${c.name}`)
    w(); w(`_${c.tagline}_`); w(); w('**' + c.oneLiner + '**'); w()
    w('| | |'); w('| --- | --- |')
    w(`| Who it is for | ${c.whoItsFor} |`)
    w(`| Audience | ${c.audience} |`)
    w(`| Difficulty | ${c.difficulty} (${c.faceOnCamera} on camera) |`)
    w(`| Startup cost | ${c.startupCost} |`)
    w(`| Time per video | ${c.timePerVideo} |`)
    w(`| Cadence | ${c.cadence} |`)
    w()
    w('### Why now'); w(); w(c.whyNow); w()
    w('### Moat'); w(); w(c.moat); w()
    w('### First 10 videos'); w()
    w('| # | Title | Type | Why |'); w('| --- | --- | --- | --- |')
    ;(c.first10Videos || []).forEach((v, i) => w(`| ${i + 1} | ${v.title} | ${v.type} | ${v.why} |`))
    w()
    w('### Title formulas'); w(); ul(c.titleFormulas); w()
    w('### Thumbnail system'); w(); w(c.thumbnailSystem); w()
    w('### Money'); w()
    w('| Stream | Unlock at | Realistic |'); w('| --- | --- | --- |')
    ;(c.monetization || []).forEach((m) => w(`| ${m.stream} | ${m.unlockAt} | ${m.realism} |`))
    w()
    w('### Risks'); w(); (c.risks || []).forEach((r) => w(`- **${r.risk}** - ${r.mitigation}`)); w()
    w('### Milestones'); w()
    w(`- Day 30: ${c.milestones?.day30 || ''}`)
    w(`- Day 90: ${c.milestones?.day90 || ''}`)
    w(`- Day 365: ${c.milestones?.day365 || ''}`)
    w()
    w(`**Pick it if:** ${c.pickIf}`); w()
    w(`**Skip it if:** ${c.skipIf}`); w()
  }
  flush('CHANNEL-CONCEPTS.md')
}

/* ------------------------------------------------------- 365 plan */
const planDir = join(C, 'plan')
if (existsSync(planDir)) {
  const weeks = []
  for (const f of readdirSync(planDir).filter((x) => x.endsWith('.json')).sort()) {
    const v = j(join(planDir, f))
    ;(Array.isArray(v) ? v : v?.weeks || []).forEach((x) => weeks.push(x))
  }
  weeks.sort((a, b) => a.week - b.week)
  if (weeks.length) {
    w('# The 365-Day Plan'); w(); w(NOTE)
    w('One entry per day for a year. Tick them off in the app, or print this and use a pen.'); w()
    w('| Phase | Weeks | Focus |'); w('| --- | --- | --- |')
    w('| Foundation | 1-13 | Build the machine |')
    w('| Traction | 14-26 | Find what works |')
    w('| Scale | 27-39 | Systemise and multiply |')
    w('| Monetize | 40-52 | Turn attention into income |')
    w()
    for (const wk of weeks) {
      w(`## Week ${wk.week} - ${wk.theme}`)
      w(); w(`**Goal:** ${wk.goal}  `)
      w(`**Milestone:** ${wk.milestone}  `)
      w(`**KPI:** ${wk.kpi}`)
      if (wk.watchOut) { w(`  `); w(`**Watch out:** ${wk.watchOut}`) }
      w()
      for (const d of wk.days || []) {
        w(`### Day ${d.day} (${d.dow}) - ${d.title}`)
        w(); w(`\`${d.focus}\` - ${d.minutes} min`); w()
        ;(d.tasks || []).forEach((t) => w(`- [ ] ${t.t} _(${t.m}m)_`))
        const plat = (d.platform || []).filter((p) => p.p && p.p !== 'none')
        if (plat.length) { w(); plat.forEach((p) => w(`- **${p.p}:** ${p.a}`)) }
        w(); w(`**Lever:** ${d.lever}  `); w(`**Deliverable:** ${d.deliverable}`); w()
      }
    }
    flush('365-DAY-PLAN.md')
  }
}

/* ------------------------------------------------------------ seo */
const seo = j(join(C, 'seo.json'))
if (seo) {
  w('# Research, SEO and Packaging'); w(); w(NOTE); w(seo.intro || ''); w()
  w('## How discovery works'); w(); ul(seo.philosophy); w()
  w('## The research run'); w()
  ;(seo.keywordWorkflow?.steps || []).forEach((s) => { w(`${s.n}. **${s.do}** - ${s.detail}`); w(`   _Output: ${s.output}_`) })
  w()
  w('## Title formulas'); w()
  w('| Formula | Pattern | Example |'); w('| --- | --- | --- |')
  ;(seo.titleFormulas || []).forEach((f) => w(`| ${f.name} | \`${f.pattern}\` | ${f.example} |`))
  w()
  w('## Title rules'); w(); ul(seo.titleRules); w()
  w('## Thumbnail rules'); w()
  ;(seo.thumbnailRules || []).forEach((r) => w(`- **${r.rule}** - ${r.why} _(check: ${r.check})_`))
  w()
  w('## Diagnosing a video'); w()
  ;(seo.diagnostic || []).forEach((d) => {
    w(`### ${d.symptom}`); w(); w(d.meaning); w()
    w('**Do:**'); ul(d.do); w(); w('**Do not:**'); ul(d.dont); w()
  })
  w('## Myths'); w()
  w('| Myth | Truth |'); w('| --- | --- |')
  ;(seo.myths || []).forEach((m) => w(`| ${m.myth} | ${m.truth} |`))
  w()
  flush('SEO-AND-PACKAGING.md')
}

/* --------------------------------------------------- distribution */
const dist = j(join(C, 'distribution.json'))
if (dist) {
  w('# Distribution and Repurposing'); w(); w(NOTE); w(dist.intro || ''); w()
  w('## The focus doctrine'); w(); ul(dist.focusDoctrine); w()
  w('## Platforms'); w()
  for (const p of dist.platforms || []) {
    w(`### ${p.name} (${p.role})`)
    w(); w(p.whyItMatters); w()
    w(`- **Best for:** ${p.bestFor}`)
    w(`- **Worst for:** ${p.worstFor}`)
    w(`- **Cadence:** ${p.cadence} - **Time:** ${p.timeCost} - **Payoff:** ${p.payoff}`)
    w(); w('**Playbook**'); w(); ul(p.playbook); w()
    if (p.specs?.length) { w('**Specs**'); w(); p.specs.forEach((s) => w(`- ${s.asset}: ${s.spec}`)); w() }
  }
  w('## One video into ' + (dist.repurpose?.outputs || []).length + ' assets'); w()
  w('| Asset | Platform | From | Time |'); w('| --- | --- | --- | --- |')
  ;(dist.repurpose?.outputs || []).forEach((o) => w(`| ${o.asset} | ${o.platform} | ${o.from} | ${o.time} |`))
  w()
  w('## Launch day'); w()
  ;(dist.launchDay?.timeline || []).forEach((t) => w(`- **${t.when}** - ${t.do} _(${t.why})_`))
  w()
  flush('DISTRIBUTION.md')
}

/* ------------------------------------------------------- toolkit */
const tk = j(join(C, 'toolkit.json'))
if (tk) {
  w('# Gear, Software and Studio Setup'); w(); w(NOTE); w(tk.intro || ''); w()
  w('## Buying laws'); w(); ul(tk.buyingLaws); w()
  for (const t of tk.tiers || []) {
    w(`## ${t.tier} (${t.budget})`); w(); w(t.whoFor); w()
    w('| Category | Get | Why | Cheaper |'); w('| --- | --- | --- | --- |')
    ;(t.items || []).forEach((i) => w(`| ${i.cat} | ${i.pick} | ${i.why} | ${i.budgetAlt || ''} |`))
    w(); w(`**Upgrade when:** ${t.upgradeWhen}`); w()
  }
  w('## Software'); w()
  for (const s of tk.software || []) {
    w(`### ${s.cat}`); w()
    w('| Tool | Cost | OS | Best for |'); w('| --- | --- | --- | --- |')
    ;(s.options || []).forEach((o) => w(`| ${o.name} | ${o.cost} | ${o.os} | ${o.bestFor} |`))
    w()
  }
  if (tk.room) {
    w('## Room'); w()
    for (const k of ['audio', 'lighting', 'background', 'immersive']) {
      if (tk.room[k]?.length) { w(`### ${k}`); w(); ul(tk.room[k]); w() }
    }
  }
  flush('GEAR-AND-TOOLKIT.md')
}

/* ----------------------------------------------------- templates */
const tp = j(join(C, 'templates.json'))
if (tp) {
  w('# Templates and Swipe Files'); w(); w(NOTE); w(tp.intro || ''); w()
  for (const t of tp.templates || []) {
    w(`## ${t.name}`); w(); w(`_${t.category} - ${t.when}_`); w(); w(t.howTo); w()
    w('```'); w(t.body); w('```'); w()
  }
  flush('TEMPLATES.md')
}
