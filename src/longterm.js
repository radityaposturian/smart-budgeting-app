// Analitik jangka panjang: 1, 2, 3, 5 tahun atau semua riwayat. Murni, bisa dites.
import { monthKey, iso } from './logic'

export const RANGES = [
  { id: 12, label: '1 Th' }, { id: 24, label: '2 Th' }, { id: 36, label: '3 Th' },
  { id: 60, label: '5 Th' }, { id: 0, label: 'Semua' }
]

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
export const shortMonth = (key) => { const [y, m] = key.split('-'); return `${BLN[+m - 1]} ${y.slice(2)}` }

// Daftar kunci bulan dari `from` sampai `to` (inklusif), format YYYY-MM.
function monthsBetween(from, to) {
  const out = []
  let [y, m] = from.split('-').map(Number)
  const [ty, tm] = to.split('-').map(Number)
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`)
    if (++m > 12) { m = 1; y++ }
  }
  return out
}

export function history(state, rangeMonths = 12, now = new Date()) {
  const end = monthKey(iso(now))
  const tx = state.transactions
  const first = tx.reduce((a, t) => (t.date < a ? t.date : a), iso(now))
  const start = rangeMonths
    ? monthKey(iso(new Date(now.getFullYear(), now.getMonth() - rangeMonths + 1, 1)))
    : monthKey(first)
  const keys = monthsBetween(start < end ? start : end, end)
  const map = Object.fromEntries(keys.map((k) => [k, { key: k, inc: 0, exp: 0, byCat: {}, count: 0 }]))
  let biggest = null
  for (const t of tx) {
    const mm = map[monthKey(t.date)]
    if (!mm) continue
    mm.count++
    if (t.type === 'income') mm.inc += t.amount
    else {
      mm.exp += t.amount
      mm.byCat[t.cat] = (mm.byCat[t.cat] || 0) + t.amount
      if (!biggest || t.amount > biggest.amount) biggest = t
    }
  }
  const months = keys.map((k) => ({ ...map[k], net: map[k].inc - map[k].exp }))
  let run = 0
  const cumulative = months.map((x) => (run += x.net))

  const yearMap = {}
  for (const x of months) {
    const yk = x.key.slice(0, 4)
    const yy = (yearMap[yk] ||= { year: yk, inc: 0, exp: 0, months: 0, byCat: {} })
    yy.inc += x.inc; yy.exp += x.exp; yy.months++
    for (const [c, v] of Object.entries(x.byCat)) yy.byCat[c] = (yy.byCat[c] || 0) + v
  }
  const years = Object.values(yearMap).map((yy, i, arr) => {
    const prev = arr[i - 1]
    const avg = yy.exp / yy.months
    const prevAvg = prev ? prev.exp / prev.months : 0
    return {
      ...yy, net: yy.inc - yy.exp, avgExp: avg,
      rate: yy.inc ? (yy.inc - yy.exp) / yy.inc : 0,
      top: Object.entries(yy.byCat).sort((a, b) => b[1] - a[1])[0] || null,
      change: prevAvg ? (avg - prevAvg) / prevAvg : null
    }
  }).reverse()

  const active = months.filter((x) => x.count)
  const inc = months.reduce((s, x) => s + x.inc, 0)
  const exp = months.reduce((s, x) => s + x.exp, 0)
  const byCat = {}
  months.forEach((x) => Object.entries(x.byCat).forEach(([c, v]) => (byCat[c] = (byCat[c] || 0) + v)))
  const withExp = active.filter((x) => x.exp > 0)
  const best = withExp.length ? withExp.reduce((a, b) => (b.net > a.net ? b : a)) : null
  const worst = withExp.length ? withExp.reduce((a, b) => (b.exp > a.exp ? b : a)) : null
  const half = Math.floor(active.length / 2)
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x.exp, 0) / a.length : 0)
  const early = avg(active.slice(0, half)), late = avg(active.slice(-half))
  let streak = 0
  for (let i = months.length - 1; i >= 0 && months[i].count && months[i].net > 0; i--) streak++

  return {
    months, cumulative, years, byCat, inc, exp, net: inc - exp,
    rate: inc ? (inc - exp) / inc : 0,
    avgExp: active.length ? exp / active.length : 0,
    activeMonths: active.length, count: active.reduce((s, x) => s + x.count, 0),
    best, worst, biggest, streak,
    trend: half && early ? (late - early) / early : null
  }
}

// Ringkasan satu tahun untuk Recap.
export function yearRecap(state, year) {
  const h = history(state, 0, new Date(+year, 11, 31))
  const months = h.months.filter((x) => x.key.startsWith(year + '-'))
  const inc = months.reduce((s, x) => s + x.inc, 0), exp = months.reduce((s, x) => s + x.exp, 0)
  const byCat = {}
  months.forEach((x) => Object.entries(x.byCat).forEach(([c, v]) => (byCat[c] = (byCat[c] || 0) + v)))
  const tx = state.transactions.filter((t) => t.date.startsWith(year + '-'))
  const exps = tx.filter((t) => t.type === 'expense')
  const notes = {}
  exps.forEach((t) => (notes[t.note] = (notes[t.note] || 0) + 1))
  const fav = Object.entries(notes).sort((a, b) => b[1] - a[1])[0] || null
  const days = new Set(exps.map((t) => t.date)).size
  const withExp = months.filter((x) => x.exp > 0)
  return {
    year, inc, exp, net: inc - exp, rate: inc ? (inc - exp) / inc : 0, count: tx.length, days,
    cats: Object.entries(byCat).sort((a, b) => b[1] - a[1]),
    fav, best: withExp.length ? withExp.reduce((a, b) => (b.net > a.net ? b : a)) : null,
    worst: withExp.length ? withExp.reduce((a, b) => (b.exp > a.exp ? b : a)) : null,
    biggest: exps.reduce((a, b) => (!a || b.amount > a.amount ? b : a), null)
  }
}

export const yearsWithData = (state) =>
  [...new Set(state.transactions.map((t) => t.date.slice(0, 4)))].sort().reverse()
