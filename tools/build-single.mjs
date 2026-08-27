#!/usr/bin/env node
/**
 * build-single.mjs
 * Inlines the whole app into one portable HTML file: dist/yt-studio-os.html
 * Everything (styles, scripts, content bundle, icon) is embedded, so the file
 * can be emailed, dropped on a USB stick, or opened on a phone with no network
 * and no other files present.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8')

// A </script> inside a string literal would terminate the inline block early.
const safe = (js) => js.replace(/<\/script/gi, '<\\/script')

const css = read('assets/app.css')
const js = ['assets/data/bundle.js', 'assets/core.js', 'assets/views-plan.js', 'assets/views-guide.js', 'assets/views-growth.js']
  .map((f) => `/* ===== ${f} ===== */\n${read(f)}`)
  .join('\n;\n')

const iconSvg = read('assets/icon.svg')
const iconUri = 'data:image/svg+xml;base64,' + Buffer.from(iconSvg).toString('base64')

let html = read('index.html')
html = html
  .replace(/\n\s*<link rel="manifest"[^>]*>/, '')
  .replace(/\n\s*<link rel="apple-touch-icon"[^>]*>/, '')
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${iconUri}" type="image/svg+xml">`)
  .replace(/\n\s*<link rel="stylesheet"[^>]*>/, `\n<style>\n${css}\n</style>`)
  .replace(/\n<!-- Content bundle[\s\S]*?<\/body>/, `\n<script>\n${safe(js)}\n</script>\n</body>`)

mkdirSync(join(ROOT, 'dist'), { recursive: true })
writeFileSync(join(ROOT, 'dist', 'yt-studio-os.html'), html)

const kb = (Buffer.byteLength(html) / 1024).toFixed(0)
console.log(`dist/yt-studio-os.html  ${kb} KB  (single file, fully offline)`)
if (/<script src=|<link rel="stylesheet"/.test(html)) {
  console.error('WARNING: an external reference survived inlining')
  process.exitCode = 1
}
