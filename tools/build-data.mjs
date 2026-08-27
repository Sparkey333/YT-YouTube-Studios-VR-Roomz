#!/usr/bin/env node
/**
 * build-data.mjs
 * Reads the JSON source of truth in /content and emits a single classic-script
 * bundle at /assets/data/bundle.js.
 *
 * Why a .js bundle instead of fetching .json?
 *   The app must work when opened directly from disk (file://). Browsers block
 *   fetch() and ES-module imports over file:// for security, but a plain
 *   <script src> tag still loads. So the data ships as one script that assigns
 *   window.YTS_DATA. Same file works over http(s) with zero changes.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = join(ROOT, 'content')
const OUT_DIR = join(ROOT, 'assets', 'data')

const MODULES = ['concepts', 'playbook', 'seo', 'distribution', 'toolkit', 'templates']

const problems = []
const warn = (m) => problems.push(m)

function readJSON(path, label) {
  if (!existsSync(path)) { warn(`MISSING ${label}: ${path}`); return null }
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (e) {
    warn(`INVALID JSON ${label}: ${e.message}`)
    return null
  }
}

const data = { meta: {}, plan: [] }

for (const m of MODULES) {
  const v = readJSON(join(CONTENT, `${m}.json`), m)
  if (v) data[m] = v
}

// --- 365-day plan: many files, merged and sorted -------------------------
const planDir = join(CONTENT, 'plan')
const planFiles = existsSync(planDir)
  ? readdirSync(planDir).filter((f) => f.endsWith('.json')).sort()
  : []

const seenWeeks = new Map()
for (const f of planFiles) {
  const v = readJSON(join(planDir, f), `plan/${f}`)
  if (!v) continue
  const weeks = Array.isArray(v) ? v : v.weeks
  if (!Array.isArray(weeks)) { warn(`plan/${f}: no "weeks" array`); continue }
  for (const w of weeks) {
    if (seenWeeks.has(w.week)) {
      warn(`DUPLICATE week ${w.week} in plan/${f} (also in ${seenWeeks.get(w.week)})`)
      continue
    }
    seenWeeks.set(w.week, f)
    data.plan.push(w)
  }
}
data.plan.sort((a, b) => a.week - b.week)

// --- integrity checks ----------------------------------------------------
const days = data.plan.flatMap((w) => w.days || [])
const dayNums = days.map((d) => d.day)
const uniqueDays = new Set(dayNums)

if (data.plan.length !== 52) warn(`expected 52 weeks, got ${data.plan.length}`)
if (uniqueDays.size !== dayNums.length) {
  const dupes = dayNums.filter((n, i) => dayNums.indexOf(n) !== i)
  warn(`duplicate day numbers: ${[...new Set(dupes)].join(', ')}`)
}
for (let i = 1; i <= 365; i++) if (!uniqueDays.has(i)) warn(`missing day ${i}`)

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
for (const d of days) {
  const expected = DOW[(d.day - 1) % 7]
  if (d.dow !== expected) { d.dow = expected }          // normalise silently
  const sum = (d.tasks || []).reduce((a, t) => a + (Number(t.m) || 0), 0)
  if (sum && d.minutes && sum !== d.minutes) d.minutes = sum // trust the tasks
  if (!d.minutes) d.minutes = sum
}

// week/phase normalisation so the UI can group safely
const PHASES = [
  { id: 'Foundation', from: 1, to: 13, label: 'Foundation', sub: 'Build the machine' },
  { id: 'Traction', from: 14, to: 26, label: 'Traction', sub: 'Find what works' },
  { id: 'Scale', from: 27, to: 39, label: 'Scale', sub: 'Systemise and multiply' },
  { id: 'Monetize', from: 40, to: 52, label: 'Monetize', sub: 'Turn attention into income' },
]
for (const w of data.plan) {
  const p = PHASES.find((x) => w.week >= x.from && w.week <= x.to)
  if (p) w.phase = p.id
}

data.meta = {
  phases: PHASES,
  weeks: data.plan.length,
  days: days.length,
  totalMinutes: days.reduce((a, d) => a + (d.minutes || 0), 0),
  builtFrom: planFiles,
  version: 1,
}

// --- emit ----------------------------------------------------------------
mkdirSync(OUT_DIR, { recursive: true })
const json = JSON.stringify(data)
const banner = `/* GENERATED FILE - do not edit by hand.
   Source of truth: /content/*.json  ->  rebuild with: node tools/build-data.mjs */\n`
writeFileSync(join(OUT_DIR, 'bundle.js'), `${banner}window.YTS_DATA=${json};\n`)

const kb = (json.length / 1024).toFixed(1)
console.log(`bundle.js  ${kb} KB`)
console.log(`modules    ${MODULES.filter((m) => data[m]).join(', ') || 'none'}`)
console.log(`plan       ${data.plan.length} weeks / ${days.length} days / ${data.meta.totalMinutes} min`)
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`)
  for (const p of problems) console.log('  - ' + p)
  process.exitCode = problems.some((p) => p.startsWith('INVALID') || p.startsWith('MISSING')) ? 1 : 0
} else {
  console.log('\nno problems')
}
