// Generates PNG icons (no deps) : gradient ring on dark bg
import zlib from 'node:zlib'
import fs from 'node:fs'

function crc32(buf) {
  let c, crc = ~0
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return ~crc >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  const c = size / 2, R = size * 0.293, W = size * 0.086, dot = size * 0.11
  const A = [124, 92, 255], B = [25, 211, 162]
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const i = y * (size * 4 + 1) + 1 + x * 4
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy)
      const t = Math.min(1, Math.max(0, (x + y) / (2 * size)))
      const col = A.map((a, k) => a + (B[k] - a) * t)
      let px = [11, 11, 26], a = 255
      let ang = Math.atan2(dy, dx) + Math.PI / 2; if (ang < 0) ang += 2 * Math.PI
      const inRing = Math.abs(d - R) < W / 2 && ang < 2 * Math.PI * 0.72
      if (inRing || d < dot) px = col
      raw[i] = px[0]; raw[i + 1] = px[1]; raw[i + 2] = px[2]; raw[i + 3] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))
  ])
}
fs.writeFileSync('public/icon-192.png', png(192))
fs.writeFileSync('public/icon-512.png', png(512))
console.log('icons ok')
