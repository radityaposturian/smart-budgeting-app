// Klasifikasi kategori yang belajar dari riwayat transaksi pengguna sendiri.
// Naive Bayes multinomial dengan Laplace smoothing; jalan sepenuhnya di perangkat.
// Dipakai saat aturan kata kunci tidak mengenali kategori ("Lainnya"), sehingga
// koreksi kategori yang disimpan pengguna otomatis jadi data latih berikutnya.

const STOP = new Set([
  'dan', 'yang', 'buat', 'untuk', 'sama', 'dari', 'beli', 'bayar', 'bayarin', 'tadi', 'kemarin', 'lusa',
  'hari', 'ini', 'itu', 'pagi', 'siang', 'sore', 'malam', 'pas', 'aja', 'nya', 'lagi', 'the', 'with'
])

export function tokens(text) {
  return String(text || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 3 && !STOP.has(w))
}

export function train(transactions, type) {
  const classes = {}
  const vocab = new Set()
  let docs = 0
  for (const t of transactions) {
    if (t.type !== type) continue
    const ws = tokens(t.note)
    if (!ws.length) continue
    const c = (classes[t.cat] ||= { n: 0, total: 0, words: {} })
    c.n++; docs++
    for (const w of ws) { c.words[w] = (c.words[w] || 0) + 1; c.total++; vocab.add(w) }
  }
  return { classes, vocab, docs }
}

// Mengembalikan { cat, conf } atau null bila tidak ada kata yang pernah dilihat.
export function predict(model, text) {
  if (!model || !model.docs) return null
  const ws = tokens(text).filter((w) => model.vocab.has(w))
  if (!ws.length) return null
  const V = model.vocab.size
  const scores = Object.entries(model.classes).map(([cat, c]) => {
    let s = Math.log(c.n / model.docs)
    for (const w of ws) s += Math.log(((c.words[w] || 0) + 1) / (c.total + V))
    return [cat, s]
  })
  const max = Math.max(...scores.map((x) => x[1]))
  const exp = scores.map(([cat, s]) => [cat, Math.exp(s - max)])
  const z = exp.reduce((a, x) => a + x[1], 0)
  const [cat, p] = exp.reduce((a, b) => (b[1] > a[1] ? b : a))
  return { cat, conf: p / z }
}

// Melengkapi hasil parser: kalau kata kunci gagal, tebak dari kebiasaan pengguna.
export function smartCategorize(parsed, transactions, minConf = 0.55) {
  if (!parsed || parsed.cat !== 'lainnya') return parsed
  const guess = predict(train(transactions, parsed.type), parsed.note)
  if (!guess || guess.cat === 'lainnya' || guess.conf < minConf) return parsed
  return { ...parsed, cat: guess.cat, learned: Math.round(guess.conf * 100) }
}
