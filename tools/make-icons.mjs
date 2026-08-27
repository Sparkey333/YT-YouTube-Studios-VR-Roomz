#!/usr/bin/env node
/* Generates assets/icon-512.png and assets/icon-maskable.png with zero deps.
   Rasterises the same mark as assets/icon.svg using signed-distance fields,
   then encodes a PNG by hand (zlib is in node core). */
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets')
const N = 512

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const smooth = (d, w = 1) => Math.min(1, Math.max(0, 0.5 - d / w))   // 1 inside, 0 outside

// signed distance to a rounded rect
function sdRoundRect(px, py, x, y, w, h, r) {
  const cx = x + w / 2, cy = y + h / 2
  const qx = Math.abs(px - cx) - (w / 2 - r)
  const qy = Math.abs(py - cy) - (h / 2 - r)
  const ax = Math.max(qx, 0), ay = Math.max(qy, 0)
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - r
}
function sdCircle(px, py, cx, cy, r) { return Math.hypot(px - cx, py - cy) - r }
// signed distance to a triangle (Inigo Quilez formulation)
function sdTri(px, py, [p0, p1, p2]) {
  const e = [[p1[0] - p0[0], p1[1] - p0[1]], [p2[0] - p1[0], p2[1] - p1[1]], [p0[0] - p2[0], p0[1] - p2[1]]]
  const v = [[px - p0[0], py - p0[1]], [px - p1[0], py - p1[1]], [px - p2[0], py - p2[1]]]
  const s = Math.sign(e[0][0] * e[2][1] - e[0][1] * e[2][0])
  let dx = Infinity, dy = Infinity
  for (let i = 0; i < 3; i++) {
    const t = Math.min(1, Math.max(0, (v[i][0] * e[i][0] + v[i][1] * e[i][1]) / (e[i][0] ** 2 + e[i][1] ** 2)))
    const qx = v[i][0] - e[i][0] * t, qy = v[i][1] - e[i][1] * t
    const cx = qx * qx + qy * qy
    const cy = s * (v[i][0] * e[i][1] - v[i][1] * e[i][0])
    if (cx < dx) dx = cx
    if (cy < dy) dy = cy
  }
  return -Math.sqrt(dx) * Math.sign(dy)
}

const STOPS = [[139, 124, 255], [34, 211, 238], [255, 77, 90]]
function grad(x, y) {                    // diagonal 3-stop gradient
  const t = Math.min(1, Math.max(0, (x + y) / (2 * N)))
  return t < 0.52 ? mix(STOPS[0], STOPS[1], t / 0.52) : mix(STOPS[1], STOPS[2], (t - 0.52) / 0.48)
}

function render(maskable) {
  const buf = Buffer.alloc(N * N * 4)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const px = x + 0.5, py = y + 0.5
      let r = 0, g = 0, b = 0, a = 0
      const put = (col, al) => {
        if (al <= 0) return
        r = col[0] * al + r * (1 - al); g = col[1] * al + g * (1 - al)
        b = col[2] * al + b * (1 - al); a = al + a * (1 - al)
      }
      // plate
      const plate = maskable ? -1 : sdRoundRect(px, py, 0, 0, N, N, 112)
      put([10, 11, 16], smooth(plate, 1.6))
      // soft gradient wash
      const wash = sdRoundRect(px, py, 28, 28, 456, 456, 92)
      put(grad(px, py), smooth(wash, 1.6) * 0.17)
      // screen outline (stroke 26)
      const scr = Math.abs(sdRoundRect(px, py, 96, 140, 320, 232, 52)) - 13
      put(grad(px, py), smooth(scr, 1.4))
      // play triangle
      put(grad(px, py), smooth(sdTri(px, py, [[228, 208], [314, 256], [228, 304]]), 1.4))
      // side dots
      put([34, 211, 238], smooth(sdCircle(px, py, 150, 256, 15), 1.4))
      put([255, 77, 90], smooth(sdCircle(px, py, 362, 256, 15), 1.4))

      const i = (y * N + x) * 4
      buf[i] = Math.round(r); buf[i + 1] = Math.round(g); buf[i + 2] = Math.round(b)
      buf[i + 3] = Math.round(a * 255)
    }
  }
  return buf
}

// ---- minimal PNG encoder ------------------------------------------------
const CRC_T = (() => {
  const t = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()
function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i++) c = CRC_T[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  const raw = Buffer.alloc(N * (N * 4 + 1))
  for (let y = 0; y < N; y++) {
    raw[y * (N * 4 + 1)] = 0                                  // filter: none
    rgba.copy(raw, y * (N * 4 + 1) + 1, y * N * 4, (y + 1) * N * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

writeFileSync(join(OUT, 'icon-512.png'), png(render(false)))
writeFileSync(join(OUT, 'icon-maskable.png'), png(render(true)))
console.log('wrote assets/icon-512.png and assets/icon-maskable.png')
