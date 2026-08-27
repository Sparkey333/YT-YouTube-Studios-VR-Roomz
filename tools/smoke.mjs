#!/usr/bin/env node
/**
 * smoke.mjs - loads the built app in headless Chromium over http:// and
 * file://, walks every route, and fails on any console error or empty view.
 * Usage: node tools/smoke.mjs [--shots]
 */
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'
import { join, dirname, extname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
let chromium
try { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')) }
catch { ({ chromium } = require('playwright')) }

const SHOTS = process.argv.includes('--shots')
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png' }

const server = createServer((req, res) => {
  let p = join(ROOT, decodeURIComponent(req.url.split('?')[0]))
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html')
  if (!existsSync(p)) { res.writeHead(404); return res.end('nope') }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' })
  res.end(readFileSync(p))
})
await new Promise((r) => server.listen(0, r))
const port = server.address().port

const ROUTES = [
  ['', 'dashboard'], ['plan', 'plan'], ['day/1', 'day-1'], ['day/200', 'day-200'],
  ['video', 'playbook'], ['concepts', 'concepts'], ['seo', 'seo-research'],
  ['seo/titles', 'seo-titles'], ['seo/thumbs', 'seo-thumbs'], ['seo/metadata', 'seo-metadata'],
  ['seo/doctor', 'seo-doctor'], ['distribute', 'distribute'], ['toolkit', 'toolkit'],
  ['templates', 'templates'], ['tracker', 'tracker'], ['settings', 'settings'],
]

const browser = await chromium.launch()
const errors = []
let checked = 0

async function walk(baseUrl, label) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 } })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] console: ${m.text()}`) })
  page.on('pageerror', (e) => errors.push(`[${label}] pageerror: ${e.message}`))

  for (const [route, name] of ROUTES) {
    await page.goto(`${baseUrl}#/${route}`, { waitUntil: 'load' })
    await page.evaluate(() => new Promise((r) => setTimeout(r, 120)))
    const info = await page.evaluate(() => {
      const v = document.getElementById('view')
      return { len: v ? v.innerText.trim().length : 0, h1: (v?.querySelector('h1, .empty b')?.innerText) || '' }
    })
    checked++
    if (info.len < 120) errors.push(`[${label}] #/${route} rendered only ${info.len} chars ("${info.h1}")`)
    if (SHOTS && label === 'http') {
      mkdirSync(join(ROOT, '.shots'), { recursive: true })
      await page.screenshot({ path: join(ROOT, '.shots', name + '.png'), fullPage: false })
    }
  }

  // deep links + interactions (http only, needs storage)
  if (label === 'http') {
    await page.goto(`${baseUrl}#/plan`, { waitUntil: 'load' })
    await page.evaluate(() => new Promise((r) => setTimeout(r, 100)))
    const before = await page.evaluate(() => window.YTS.planProgress().done)
    await page.evaluate(() => { window.YTS.act.toggleDay({ getAttribute: () => '3' }) })
    const after = await page.evaluate(() => window.YTS.planProgress().done)
    if (after !== before + 1) errors.push(`[http] ticking a day did not persist (${before} -> ${after})`)

    await page.keyboard.press('Control+k')
    await page.evaluate(() => new Promise((r) => setTimeout(r, 120)))
    const pal = await page.evaluate(() => !!document.getElementById('pal'))
    if (!pal) errors.push('[http] command palette did not open')
    await page.keyboard.type('thumbnail')
    await page.evaluate(() => new Promise((r) => setTimeout(r, 120)))
    const hits = await page.evaluate(() => document.querySelectorAll('#palRes a').length)
    if (!hits) errors.push('[http] palette search returned nothing for "thumbnail"')
    await page.keyboard.press('Escape')

    // plan day 1 is a Monday; the rendered calendar date must agree with each
    // day's weekday label or the day view contradicts itself
    const dowBad = await page.evaluate(() => {
      const out = []
      for (const d of window.YTS.DAYS) {
        const dateIso = window.YTS.addDays(window.YTS.S.startDate, d.day - 1)
        const real = new Date(dateIso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' })
        if (real !== d.dow) out.push(`day ${d.day}: plan ${d.dow} vs date ${real}`)
      }
      return out.slice(0, 5)
    })
    dowBad.forEach((m) => errors.push('[data] weekday/date mismatch - ' + m))

    const idx = await page.evaluate(() => {
      const D = window.YTS.D
      return {
        weeks: (D.plan || []).length,
        days: (D.plan || []).reduce((a, w) => a + (w.days || []).length, 0),
        stages: (D.playbook?.stages || []).length,
        concepts: (D.concepts?.concepts || []).length,
        templates: (D.templates?.templates || []).length,
        platforms: (D.distribution?.platforms || []).length,
        formulas: (D.seo?.titleFormulas || []).length,
      }
    })
    console.log('content:', JSON.stringify(idx))
    if (idx.days !== 365) errors.push(`[data] expected 365 days, got ${idx.days}`)
    if (idx.weeks !== 52) errors.push(`[data] expected 52 weeks, got ${idx.weeks}`)
  }
  await ctx.close()
}

await walk(`http://127.0.0.1:${port}/index.html`, 'http')
await walk(pathToFileURL(join(ROOT, 'index.html')).href, 'file')
if (existsSync(join(ROOT, 'dist', 'yt-studio-os.html'))) {
  await walk(pathToFileURL(join(ROOT, 'dist', 'yt-studio-os.html')).href, 'single-file')
}

await browser.close()
server.close()

console.log(`\nchecked ${checked} page loads`)
if (errors.length) {
  console.log(`\n${errors.length} problem(s):`)
  errors.forEach((e) => console.log('  - ' + e))
  process.exit(1)
}
console.log('all clear')
