// "Tanya Duitin": menjawab pertanyaan bahasa sehari-hari dari data di perangkat.
// Niat (intent) dikenali dengan pola kata; semua angka dihitung dari analyze(),
// jadi jawaban tidak mengarang angka. Murni, tanpa React, bisa dites.
import { EXPENSE_CATS, rp, iso, parseQuick, monthKey } from './logic'
import { yearRecap } from './longterm'

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)

export const SUGGESTIONS = [
  'Bulan ini boros di mana?',
  'Bisa beli HP 3jt?',
  'Prediksi akhir bulan gimana?',
  'Tips hemat dong',
  'Makan habis berapa?',
  'Kapan target tabunganku tercapai?',
  'Tahun lalu gimana?'
]

function findCat(q) {
  for (const [id, c] of Object.entries(EXPENSE_CATS)) {
    if (id === 'lainnya') continue
    const first = c.label.toLowerCase().split(/[ &]+/)[0]
    if (q.includes(first) || q.includes(id) || c.kw.some((k) => k.length > 3 && q.includes(k))) return id
  }
  return null
}

// Rata-rata surplus (pemasukan - pengeluaran) per bulan yang punya pemasukan.
export function monthlySurplus(state, a) {
  const months = {}
  for (const t of state.transactions) {
    const m = (months[monthKey(t.date)] ||= { inc: 0, exp: 0 })
    if (t.type === 'income') m.inc += t.amount; else m.exp += t.amount
  }
  const past = Object.entries(months).filter(([k, m]) => k !== a.key && m.inc > 0)
  if (past.length) return past.reduce((s, [, m]) => s + m.inc - m.exp, 0) / past.length
  return a.income ? a.income - a.forecast : 0
}

function topCats(a, n = 3) {
  return Object.entries(a.byCat).sort((x, y) => y[1] - x[1]).slice(0, n)
}

function spentSince(state, fromIso) {
  return state.transactions.filter((t) => t.type === 'expense' && t.date >= fromIso).reduce((s, t) => s + t.amount, 0)
}

export function brief(state, a) {
  if (!state.transactions.length) return 'Halo! Aku asisten Duitin. Catat transaksi pertamamu, nanti aku rangkum kondisi keuanganmu di sini tiap hari.'
  const parts = []
  if (a.limit) parts.push(`Hari ini kamu aman jajan sampai ${rp(a.safePerDay, true)}.`)
  const top = topCats(a, 1)[0]
  if (top) parts.push(`${EXPENSE_CATS[top[0]].label} paling banyak makan budget (${pct(top[1], a.spent)}%).`)
  if (a.limit && a.spent > 0) {
    parts.push(a.forecast > a.limit * 1.02
      ? `Hati-hati, prediksi akhir bulan ${rp(a.forecast, true)}, lewat ${rp(a.forecast - a.limit, true)} dari budget.`
      : `Prediksi akhir bulan ${rp(a.forecast, true)}, masih di bawah budget ${rp(a.limit, true)}.`)
  }
  if (a.streak >= 2) parts.push(`Streak hemat ${a.streak} hari 🔥`)
  return parts.join(' ') || 'Belum ada pengeluaran bulan ini. Awal yang bersih!'
}

export function answer(question, state, a, now = new Date()) {
  const q = String(question || '').toLowerCase().trim()
  if (!q) return { intent: 'empty', text: 'Tanya apa aja soal uangmu, misalnya "bulan ini boros di mana?"' }
  if (!state.transactions.length && !/^(hai|halo|hi|hello)/.test(q))
    return { intent: 'nodata', text: 'Aku belum punya data buat dianalisis. Catat beberapa transaksi dulu, atau muat data contoh di Home.' }

  const amount = /\d/.test(q) ? parseQuick(q)?.amount : null
  const cat = findCat(q)

  if (/^(hai|halo|hi|hello|pagi|siang|malam)\b/.test(q))
    return { intent: 'greet', text: 'Halo! ' + brief(state, a) }

  if (amount && /(bisa|boleh|mampu|sanggup|aman|cukup|kuat).*(beli|bayar|jajan|keluar|ambil|checkout)|beli|checkout/.test(q)) {
    const room = Math.max(0, a.limit ? a.remaining : a.income - a.spent)
    if (!a.limit && !a.income) return { intent: 'afford', text: `Aku belum tahu batasmu. Atur budget atau catat pemasukan dulu, baru aku hitung apakah ${rp(amount)} aman.` }
    if (amount <= a.safePerDay)
      return { intent: 'afford', text: `Aman ✅ ${rp(amount)} masih di bawah jatah harianmu (${rp(a.safePerDay, true)}/hari).` }
    if (amount <= room) {
      const after = (room - amount) / a.left
      return { intent: 'afford', text: `Bisa, tapi mepet ⚠️ Sisa budget bulan ini ${rp(room, true)}. Setelah beli, jatah harianmu turun dari ${rp(a.safePerDay, true)} jadi ${rp(after, true)}/hari selama ${a.left} hari.` }
    }
    const short = amount - room
    const surplus = monthlySurplus(state, a)
    const wait = surplus > 0 ? ` Dengan rata-rata sisa uang ${rp(surplus, true)}/bulan, kira-kira perlu nabung ${Math.ceil(short / surplus)} bulan.` : ''
    return { intent: 'afford', text: `Belum aman ❌ Kurang ${rp(short, true)} dari sisa budget bulan ini (${rp(room, true)}).${wait} Mau bikin target tabungan untuk ini?` }
  }

  const ym = q.match(/\b(20\d\d)\b/)
  if (ym || /tahun lalu|setahun|tahunan|tahun ini|per tahun/.test(q)) {
    const yr = ym ? ym[1] : String(now.getFullYear() - (/tahun ini/.test(q) ? 0 : 1))
    const r = yearRecap(state, yr)
    if (!r.count) return { intent: 'year', text: `Belum ada catatan di tahun ${yr}.` }
    const top = r.cats[0]
    return { intent: 'year', text: `📅 Tahun ${yr}: masuk ${rp(r.inc, true)}, keluar ${rp(r.exp, true)}, ditabung ${rp(r.net, true)} (${Math.round(r.rate * 100)}%).` +
      (top ? `\nTerbesar: ${EXPENSE_CATS[top[0]]?.label} ${rp(top[1], true)}.` : '') + '\nBuka tab Riwayat → 🎬 Recap buat versi lengkapnya.' }
  }

  if (/prediksi|akhir bulan|cukup gak|cukup nggak|cukup ga|boncos|forecast/.test(q)) {
    if (!a.limit) return { intent: 'forecast', text: `Dengan ritme sekarang, pengeluaran bulan ini diperkirakan ${rp(a.forecast, true)}. Atur budget supaya aku bisa bilang aman atau tidak.` }
    const over = a.forecast - a.limit
    return { intent: 'forecast', text: over > 0
      ? `Prediksi akhir bulan ${rp(a.forecast, true)}, lewat ${rp(over, true)} dari budget ${rp(a.limit, true)} 📈 Kurangi sekitar ${rp(over / a.left, true)}/hari biar pas.`
      : `Prediksi akhir bulan ${rp(a.forecast, true)} dari budget ${rp(a.limit, true)}. Masih ada ruang ${rp(-over, true)} 🎯` }
  }

  if (/hemat|tips|saran|irit|ngirit|kurangi/.test(q)) {
    const tips = []
    const variable = topCats(a, 5).filter(([c]) => c !== 'tagihan')
    if (variable[0]) tips.push(`Potong ${EXPENSE_CATS[variable[0][0]].label} 20% → hemat ±${rp(variable[0][1] * 0.2, true)} bulan ini.`)
    const over = Object.entries(state.budgets).filter(([c, b]) => b && (a.byCat[c] || 0) > b).map(([c]) => EXPENSE_CATS[c].label)
    if (over.length) tips.push(`Yang sudah lewat budget: ${over.join(', ')}. Tahan dulu sampai bulan depan.`)
    const big = a.daily.filter((d) => a.dailyBudget && d.v > a.dailyBudget * 1.5).length
    if (big) tips.push(`Ada ${big} hari dengan pengeluaran >1,5× jatah harian. Coba cek hari-hari itu di tab Transaksi.`)
    const sub = a.insights.find((i) => i.title === 'Langganan terdeteksi')
    if (sub) tips.push(`Cek langganan: ${sub.text}`)
    if (!tips.length) tips.push('Kebiasaanmu sudah rapi. Pertahankan dan sisihkan sisa uang ke target tabungan.')
    return { intent: 'tips', text: '💡 ' + tips.join('\n💡 ') }
  }

  if (/tabung|target|nabung|kapan/.test(q)) {
    if (!state.goals.length) return { intent: 'goals', text: 'Kamu belum punya target tabungan. Buat satu di tab Tabungan, nanti aku hitung kapan tercapai.' }
    const surplus = monthlySurplus(state, a)
    const lines = state.goals.map((g) => {
      const rest = Math.max(0, g.target - g.saved)
      if (!rest) return `${g.icon} ${g.name}: sudah tercapai 🎉`
      const when = surplus > 0 ? `±${Math.ceil(rest / surplus)} bulan lagi kalau semua sisa uang disetor` : 'belum bisa diperkirakan karena belum ada sisa uang per bulan'
      return `${g.icon} ${g.name}: ${pct(g.saved, g.target)}%, kurang ${rp(rest, true)}, ${when}.`
    })
    return { intent: 'goals', text: lines.join('\n') }
  }

  if (/skor|score|kesehatan keuangan|nilai/.test(q))
    return { intent: 'score', text: a.score == null ? 'Skor muncul setelah ada data.' : `Skormu ${a.score}/100. Skor ini dihitung dari kecepatan belanja dibanding sisa hari, prediksi akhir bulan, kategori yang lewat budget, dan rasio tabungan. Ini penilaian internal Duitin, bukan nasihat keuangan.` }

  if (cat) {
    const s = a.byCat[cat] || 0, b = state.budgets[cat] || 0, p = a.prevByCat[cat] || 0
    let t = `${EXPENSE_CATS[cat].icon} ${EXPENSE_CATS[cat].label} bulan ini ${rp(s)}`
    if (b) t += ` dari budget ${rp(b, true)} (${pct(s, b)}%)`
    t += '.'
    if (p) t += ` Bulan lalu total ${rp(p, true)}.`
    return { intent: 'category', text: t }
  }

  if (/boros|terbesar|paling banyak|kemana|ke mana|habis di|abis di/.test(q)) {
    const top = topCats(a)
    if (!top.length) return { intent: 'top', text: 'Belum ada pengeluaran bulan ini.' }
    return { intent: 'top', text: 'Pengeluaran terbesarmu bulan ini:\n' + top.map(([c, v], i) => `${i + 1}. ${EXPENSE_CATS[c].icon} ${EXPENSE_CATS[c].label}: ${rp(v, true)} (${pct(v, a.spent)}%)`).join('\n') }
  }

  if (/pemasukan|gaji|penghasilan|income/.test(q))
    return { intent: 'income', text: `Pemasukan bulan ini ${rp(a.income)}. Pengeluaran ${rp(a.spent)}, jadi selisihnya ${rp(a.income - a.spent)}.` }

  if (/sisa|budget|jatah/.test(q))
    return { intent: 'left', text: a.limit ? `Sisa budget ${rp(a.remaining, true)} untuk ${a.left} hari, atau ${rp(a.safePerDay, true)}/hari.` : 'Kamu belum mengatur budget. Atur di tab Budget ya.' }

  if (/hari ini|minggu|seminggu|bulan ini|berapa|total|pengeluaran|habis|abis|keluar/.test(q)) {
    const t = iso(now)
    if (/hari ini/.test(q)) return { intent: 'total', text: `Pengeluaran hari ini ${rp(spentSince(state, t))}.` }
    if (/minggu/.test(q)) return { intent: 'total', text: `Pengeluaran 7 hari terakhir ${rp(spentSince(state, iso(now.getTime() - 6 * 864e5)))}.` }
    return { intent: 'total', text: `Pengeluaran bulan ini ${rp(a.spent)} dari ${a.day} hari berjalan, rata-rata ${rp(a.spent / Math.max(1, a.day), true)}/hari.` }
  }

  return { intent: 'help', text: 'Aku belum paham pertanyaan itu 🙏 Coba tanya: "boros di mana?", "bisa beli sepatu 500rb?", "prediksi akhir bulan", "tips hemat", atau "kapan target tercapai?"' }
}

// Ringkasan fakta untuk model bahasa di perangkat (opsional).
export function factsFor(state, a) {
  const cats = topCats(a, 5).map(([c, v]) => `${EXPENSE_CATS[c].label} ${rp(v)}`).join('; ')
  return [
    `Bulan: ${a.key}, hari ke-${a.day} dari ${a.dim}.`,
    `Pemasukan ${rp(a.income)}, pengeluaran ${rp(a.spent)}, budget ${a.limit ? rp(a.limit) : 'belum diatur'}.`,
    a.limit ? `Aman per hari ${rp(a.safePerDay)}, prediksi akhir bulan ${rp(a.forecast)}.` : '',
    cats ? `Kategori terbesar: ${cats}.` : '',
    state.goals.length ? `Target: ${state.goals.map((g) => `${g.name} ${rp(g.saved)}/${rp(g.target)}`).join('; ')}.` : ''
  ].filter(Boolean).join('\n')
}
