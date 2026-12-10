// ---------- Kategori ----------
export const EXPENSE_CATS = {
  makan: { label: 'Makan & Minum', icon: '🍜', color: '#ff8a5c', kw: ['makan', 'minum', 'kopi', 'bakso', 'nasi', 'ayam', 'sate', 'warteg', 'resto', 'cafe', 'snack', 'jajan', 'gofood', 'grabfood', 'shopeefood', 'indomaret', 'alfamart', 'sarapan', 'lunch', 'dinner', 'boba', 'mie'] },
  transport: { label: 'Transport', icon: '🚗', color: '#4cc9f0', kw: ['grab', 'gojek', 'gocar', 'goride', 'ojek', 'bensin', 'pertalite', 'parkir', 'tol', 'krl', 'mrt', 'busway', 'transjakarta', 'taksi', 'kereta', 'tiket', 'maxim'] },
  belanja: { label: 'Belanja', icon: '🛍️', color: '#f72585', kw: ['belanja', 'shopee', 'tokopedia', 'lazada', 'baju', 'sepatu', 'tas', 'skincare', 'beli', 'tiktok', 'supermarket', 'hypermart'] },
  tagihan: { label: 'Tagihan', icon: '🧾', color: '#ffd166', kw: ['listrik', 'pln', 'air', 'pdam', 'internet', 'wifi', 'indihome', 'pulsa', 'paket data', 'kos', 'kontrakan', 'sewa', 'cicilan', 'bpjs', 'asuransi', 'pajak', 'token'] },
  hiburan: { label: 'Hiburan', icon: '🎮', color: '#9b5de5', kw: ['netflix', 'spotify', 'youtube', 'game', 'bioskop', 'nonton', 'konser', 'steam', 'disney', 'liburan', 'wisata', 'karaoke', 'topup', 'top up'] },
  kesehatan: { label: 'Kesehatan', icon: '💊', color: '#06d6a0', kw: ['obat', 'dokter', 'apotek', 'rumah sakit', 'rs', 'klinik', 'vitamin', 'gym', 'olahraga', 'dentist', 'gigi'] },
  pendidikan: { label: 'Pendidikan', icon: '📚', color: '#118ab2', kw: ['kuliah', 'ukt', 'spp', 'buku', 'kursus', 'les', 'udemy', 'seminar', 'sekolah', 'fotokopi'] },
  lainnya: { label: 'Lainnya', icon: '✨', color: '#8d99ae', kw: [] }
}
export const INCOME_CATS = {
  gaji: { label: 'Gaji', icon: '💼', color: '#19d3a2', kw: ['gaji', 'salary', 'payroll'] },
  bonus: { label: 'Bonus', icon: '🎁', color: '#ffd166', kw: ['bonus', 'thr', 'hadiah', 'cashback', 'komisi'] },
  sampingan: { label: 'Sampingan', icon: '💡', color: '#4cc9f0', kw: ['freelance', 'jual', 'proyek', 'project', 'honor', 'dividen', 'bunga'] },
  lainnya: { label: 'Lainnya', icon: '➕', color: '#8d99ae', kw: ['terima', 'masuk', 'transfer masuk', 'uang saku', 'dikasih'] }
}
export const catInfo = (type, id) => (type === 'income' ? INCOME_CATS : EXPENSE_CATS)[id] || EXPENSE_CATS.lainnya

// ---------- Format ----------
export const rp = (n, compact = false) => {
  const v = Math.round(n || 0)
  if (compact && Math.abs(v) >= 1000) {
    if (Math.abs(v) >= 1e9) return 'Rp' + (v / 1e9).toFixed(1).replace('.0', '') + 'M'
    if (Math.abs(v) >= 1e6) return 'Rp' + (v / 1e6).toFixed(1).replace('.0', '') + 'jt'
    return 'Rp' + Math.round(v / 1000) + 'rb'
  }
  return (v < 0 ? '-' : '') + 'Rp' + Math.abs(v).toLocaleString('id-ID')
}
export const iso = (d) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
export const today = () => iso(new Date())
export const monthKey = (d) => String(d).slice(0, 7)
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate()
export const uid = () => Math.random().toString(36).slice(2, 10)
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export const monthName = (key) => { const [y, m] = key.split('-'); return `${BULAN[+m - 1]} ${y}` }
export const dayLabel = (s) => {
  const t = today(); const y = iso(Date.now() - 864e5)
  if (s === t) return 'Hari ini'
  if (s === y) return 'Kemarin'
  const d = new Date(s + 'T00:00:00')
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}`
}

// ---------- Smart parser: "makan siang 35rb kemarin" ----------
const UNIT_MULT = { juta: 1e6, jt: 1e6, m: 1e6, ribu: 1e3, rb: 1e3, k: 1e3 }
const THOUSAND_UNITS = new Set(['rb', 'k', 'ribu'])

// Mengubah teks angka + satuan menjadi nilai rupiah.
// Aturan: koma = desimal; titik dengan tepat 3 digit di belakangnya = pemisah ribuan
// (kecuali satuan juta, mis. "1.500jt" tetap desimal); selain itu titik = desimal.
function toAmount(raw, unit) {
  let s = raw
  if (/^\d{1,3}(\.\d{3})+$/.test(s) && (!unit || THOUSAND_UNITS.has(unit))) s = s.replace(/\./g, '')
  else if (/^\d{1,3}([.,]\d{3})+$/.test(s) && !unit) s = s.replace(/[.,]/g, '')
  else if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '')
  const n = parseFloat(s)
  return isFinite(n) ? Math.round(n * (UNIT_MULT[unit] || 1)) : NaN
}

// Keyword pendek (<=3 huruf) harus kata utuh; keyword panjang boleh berimbuhan di belakang
// ("makan" cocok "makanan", tapi "rs" tidak cocok "kursus").
function hasKeyword(text, kw) {
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(^|[^a-z0-9])${esc}${kw.length <= 3 ? '($|[^a-z0-9])' : ''}`)
  return re.test(text)
}

export function parseQuick(text) {
  const t = text.toLowerCase().trim()
  if (!t) return null

  const found = []
  for (const m of t.matchAll(/(\d+(?:[.,]\d+)*)\s*(juta|jt|ribu|rb|k|m)?(?![a-z0-9])/g)) {
    const amount = toAmount(m[1], m[2])
    if (isFinite(amount) && amount > 0) found.push({ amount, unit: m[2], text: m[0], index: m.index })
  }
  if (!found.length) return null
  // Angka bersatuan (rb/jt/k) lebih meyakinkan daripada angka biasa ("2 bulan"); lalu ambil yang terbesar.
  const pool = found.some((f) => f.unit) ? found.filter((f) => f.unit) : found
  const pick = pool.reduce((a, b) => (b.amount > a.amount ? b : a))
  const amount = pick.amount

  let date = today()
  if (/\bkemarin\b/.test(t)) date = iso(Date.now() - 864e5)
  else if (/\blusa\b/.test(t)) date = iso(Date.now() - 2 * 864e5)

  let note = (t.slice(0, pick.index) + ' ' + t.slice(pick.index + pick.text.length))
    .replace(/\b(kemarin|lusa|hari ini|tadi)\b/g, ' ').replace(/\s+/g, ' ').trim()
  note = note ? note[0].toUpperCase() + note.slice(1) : ''

  const isIncome = Object.values(INCOME_CATS).some((c) => c.kw.some((k) => hasKeyword(t, k))) &&
    !/\b(beli|bayar|bayarin)\b/.test(t)
  const type = isIncome ? 'income' : 'expense'
  const table = type === 'income' ? INCOME_CATS : EXPENSE_CATS
  let cat = 'lainnya'
  for (const [id, c] of Object.entries(table)) if (c.kw.some((k) => hasKeyword(t, k))) { cat = id; break }
  return { type, amount, cat, note: note || catInfo(type, cat).label, date }
}

// ---------- Analitik ----------
export function analyze(state, now = new Date()) {
  const key = monthKey(iso(now))
  const y = now.getFullYear(), mo = now.getMonth()
  const dim = daysInMonth(y, mo), day = now.getDate(), left = dim - day + 1
  const prevKey = monthKey(iso(new Date(y, mo - 1, 15)))
  const tx = state.transactions
  const cur = tx.filter((t) => monthKey(t.date) === key)
  const prev = tx.filter((t) => monthKey(t.date) === prevKey)
  const sum = (a, type) => a.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0)

  const income = sum(cur, 'income'), spent = sum(cur, 'expense')
  const prevSpent = sum(prev, 'expense')
  const byCat = {}, prevByCat = {}
  cur.filter((t) => t.type === 'expense').forEach((t) => (byCat[t.cat] = (byCat[t.cat] || 0) + t.amount))
  prev.filter((t) => t.type === 'expense').forEach((t) => (prevByCat[t.cat] = (prevByCat[t.cat] || 0) + t.amount))

  const budgetTotal = Object.values(state.budgets).reduce((s, v) => s + (v || 0), 0)
  const limit = budgetTotal || income || 0
  const remaining = limit - spent
  const safePerDay = limit ? Math.max(0, remaining) / left : 0
  // Pengeluaran tetap (kategori tagihan + langganan yang berulang antar bulan) tidak boleh
  // dilinearkan; hanya pengeluaran variabel yang diproyeksikan ke sisa hari.
  const recurring = new Set(recurringKeys(tx))
  const isFixed = (t) => t.cat === 'tagihan' || recurring.has(t.note.toLowerCase() + '|' + t.amount)
  const fixedSpent = cur.filter((t) => t.type === 'expense' && isFixed(t)).reduce((s, t) => s + t.amount, 0)
  const variableSpent = spent - fixedSpent
  const forecast = spent + (day > 0 ? (variableSpent / day) * (dim - day) : 0)

  // pengeluaran per hari (bulan ini)
  const daily = Array.from({ length: dim }, (_, i) => {
    const d = `${key}-${String(i + 1).padStart(2, '0')}`
    return { d, v: cur.filter((t) => t.type === 'expense' && t.date === d).reduce((s, t) => s + t.amount, 0) }
  })
  // 7 hari terakhir
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = iso(Date.now() - (6 - i) * 864e5)
    return { d, v: tx.filter((t) => t.type === 'expense' && t.date === d).reduce((s, t) => s + t.amount, 0) }
  })

  // streak hari hemat (di bawah safe/avg harian budget)
  const dailyBudget = limit ? limit / dim : 0
  let streak = 0
  if (dailyBudget) {
    for (let i = 0; i < day; i++) {
      const d = iso(new Date(y, mo, day - i))
      const v = tx.filter((t) => t.type === 'expense' && t.date === d).reduce((s, t) => s + t.amount, 0)
      if (v <= dailyBudget) streak++; else break
    }
  }

  // skor kesehatan keuangan 0-100
  let score = 70
  if (limit) {
    const pace = spent / limit, timePace = day / dim
    score = 100 - Math.max(0, (pace - timePace) * 120)
    if (forecast > limit) score -= Math.min(25, ((forecast - limit) / limit) * 60)
    const over = Object.entries(state.budgets).filter(([c, b]) => b && (byCat[c] || 0) > b).length
    score -= over * 6
  }
  if (income > 0) { const sr = (income - spent) / income; score += Math.max(-10, Math.min(10, sr * 20)) }
  score = tx.length || budgetTotal ? Math.round(Math.max(5, Math.min(100, score))) : null

  // insight
  const insights = []
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0]
  if (!tx.length) insights.push({ tone: 'info', icon: '👋', title: 'Mulai catat', text: 'Ketik "makan siang 35rb" di tombol + dan gue kategorikan otomatis.' })
  if (limit && forecast > limit * 1.02)
    insights.push({ tone: 'bad', icon: '📈', title: 'Prediksi boncos', text: `Dengan ritme sekarang, bulan ini bakal habis ${rp(forecast, true)} — lewat ${rp(forecast - limit, true)} dari budget. Kurangi ~${rp((forecast - limit) / left, true)}/hari.` })
  else if (limit && spent > 0)
    insights.push({ tone: 'good', icon: '🎯', title: 'Jalur aman', text: `Prediksi akhir bulan ${rp(forecast, true)} dari budget ${rp(limit, true)}. Lanjutkan!` })
  Object.entries(state.budgets).forEach(([c, b]) => {
    const s = byCat[c] || 0
    if (!b) return
    if (s > b) insights.push({ tone: 'bad', icon: '🚨', title: `${EXPENSE_CATS[c].label} lewat budget`, text: `Terpakai ${rp(s, true)} dari ${rp(b, true)} (+${rp(s - b, true)}).` })
    else if (s / b >= 0.8) insights.push({ tone: 'warn', icon: '⚠️', title: `${EXPENSE_CATS[c].label} hampir habis`, text: `${Math.round((s / b) * 100)}% terpakai, sisa ${rp(b - s, true)}.` })
  })
  if (top) insights.push({ tone: 'info', icon: EXPENSE_CATS[top[0]].icon, title: `Terbesar: ${EXPENSE_CATS[top[0]].label}`, text: `${Math.round((top[1] / spent) * 100)}% dari total pengeluaranmu bulan ini (${rp(top[1], true)}).` })
  if (prevSpent > 0 && spent > 0) {
    const expected = prevSpent * (day / dim)
    const diff = (spent - expected) / expected
    if (Math.abs(diff) > 0.1)
      insights.push({ tone: diff > 0 ? 'warn' : 'good', icon: diff > 0 ? '🔺' : '🔻', title: 'Vs bulan lalu', text: `Pengeluaran ${Math.abs(Math.round(diff * 100))}% ${diff > 0 ? 'lebih tinggi' : 'lebih rendah'} dari pace bulan lalu.` })
  }
  if (streak >= 2) insights.push({ tone: 'good', icon: '🔥', title: `${streak} hari hemat beruntun`, text: 'Pengeluaran harianmu di bawah rata-rata budget. Keren!' })
  const subs = detectRecurring(tx)
  if (subs.length) insights.push({ tone: 'info', icon: '🔁', title: 'Langganan terdeteksi', text: `${subs.slice(0, 3).map((s) => s.note).join(', ')} — total ±${rp(subs.reduce((a, s) => a + s.amount, 0), true)}/bulan.` })

  if (!insights.length)
    insights.push({ tone: 'info', icon: '🌱', title: 'Awal bulan yang bersih', text: 'Belum ada pengeluaran bulan ini. Batas harianmu dihitung dari budget yang kamu atur.' })

  return { key, income, spent, remaining, limit, safePerDay, forecast, byCat, prevByCat, daily, last7, streak, score, insights, day, dim, left, budgetTotal, prevSpent, dailyBudget }
}

// Kunci "catatan|nominal" untuk pengeluaran yang muncul di >= 2 bulan berbeda.
function recurringKeys(tx) {
  const map = {}
  tx.filter((t) => t.type === 'expense').forEach((t) => {
    const k = t.note.toLowerCase() + '|' + t.amount
    ;(map[k] ||= new Set()).add(monthKey(t.date))
  })
  return Object.entries(map).filter(([, s]) => s.size >= 2).map(([k]) => k)
}

function detectRecurring(tx) {
  return recurringKeys(tx).map((k) => {
    const [note, amount] = k.split('|'); return { note: note[0].toUpperCase() + note.slice(1), amount: +amount }
  })
}

// ---------- Data contoh ----------
export function demoData() {
  const now = new Date(); const y = now.getFullYear(), m = now.getMonth(); const d = now.getDate()
  const tx = []
  const add = (type, amount, cat, note, date) => { if (date <= now) tx.push({ id: uid(), type, amount, cat, note, date: iso(date) }) }
  const r = (n) => Math.floor(Math.random() * n)
  // 3 tahun riwayat: gaji & harga naik tiap tahun, ada THR, belanja akhir tahun, liburan.
  for (let off = -35; off <= 0; off++) {
    const base = new Date(y, m + off, 1)
    const by = base.getFullYear(), bm = base.getMonth()
    const age = Math.floor((off + 35) / 12) // 0, 1, 2
    const grow = 1 + age * 0.1
    const round = (v) => Math.round(v / 1000) * 1000
    add('income', [7500000, 8500000, 9500000][age], 'gaji', 'Gaji bulanan', new Date(by, bm, 1))
    if (bm === 2) add('income', [7500000, 8500000, 9500000][age], 'bonus', 'THR', new Date(by, bm, 20))
    if (off % 4 === 0) add('income', 500000 + r(20) * 100000, 'sampingan', 'Freelance desain', new Date(by, bm, 15))
    add('expense', [1200000, 1350000, 1500000][age], 'tagihan', 'Kos', new Date(by, bm, 2))
    add('expense', 186000, 'hiburan', 'Netflix', new Date(by, bm, 3))
    add('expense', 350000, 'tagihan', 'Internet', new Date(by, bm, 4))
    if (bm === 11) add('expense', round((900000 + r(900) * 1000) * grow), 'belanja', 'Belanja akhir tahun', new Date(by, bm, 12))
    if (bm === 6) add('expense', round((1500000 + r(1500) * 1000) * grow), 'hiburan', 'Liburan', new Date(by, bm, 18))
    if (bm === 7) add('expense', 2500000, 'pendidikan', 'UKT', new Date(by, bm, 10))
    const last = off === 0 ? d : daysInMonth(by, bm)
    for (let i = 5; i <= last; i++) {
      const dt = new Date(by, bm, i)
      add('expense', round((18000 + r(30) * 1000) * grow), 'makan', ['Sarapan', 'Makan siang', 'Kopi', 'Makan malam'][r(4)], dt)
      if (i % 2 === 0) add('expense', round((12000 + r(25) * 1000) * grow), 'transport', ['Grab', 'KRL', 'Bensin'][r(3)], dt)
      if (i % 7 === 0) add('expense', round((90000 + r(300) * 1000) * grow), 'belanja', ['Shopee', 'Baju', 'Skincare'][r(3)], dt)
      if (i % 11 === 0) add('expense', round((60000 + r(150) * 1000) * grow), 'hiburan', ['Bioskop', 'Game', 'Nongkrong'][r(3)], dt)
      if (i === 23 && off % 3 === 0) add('expense', round((80000 + r(200) * 1000) * grow), 'kesehatan', ['Apotek', 'Dokter', 'Vitamin'][r(3)], dt)
    }
  }
  return {
    transactions: tx,
    budgets: { makan: 1800000, transport: 600000, belanja: 800000, tagihan: 2100000, hiburan: 500000, kesehatan: 200000, pendidikan: 0, lainnya: 300000 },
    goals: [
      { id: uid(), name: 'Dana Darurat', icon: '🛟', target: 20000000, saved: 7500000 },
      { id: uid(), name: 'Liburan Bali', icon: '🏝️', target: 6000000, saved: 2200000 }
    ]
  }
}
export const emptyState = () => ({ transactions: [], budgets: {}, goals: [] })
