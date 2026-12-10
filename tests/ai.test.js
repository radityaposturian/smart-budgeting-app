import { describe, it, expect } from 'vitest'
import { analyze, iso } from '../src/logic'
import { answer, brief, monthlySurplus } from '../src/advisor'
import { train, predict, smartCategorize, tokens } from '../src/ml'
import { reducer } from '../src/store'
import { validBackup } from '../src/Settings'

const now = new Date(2026, 11, 10) // 10 Des 2026
const d = (day, m = 11) => iso(new Date(2026, m, day))
const tx = (id, type, amount, cat, note, date) => ({ id, type, amount, cat, note, date })

const state = {
  transactions: [
    tx('1', 'income', 5000000, 'gaji', 'Gaji', d(1)),
    tx('2', 'expense', 1000000, 'makan', 'Makan siang', d(2)),
    tx('3', 'expense', 300000, 'transport', 'Grab', d(3)),
    tx('4', 'expense', 200000, 'belanja', 'Shopee', d(10)),
    tx('5', 'income', 5000000, 'gaji', 'Gaji', d(1, 10)),
    tx('6', 'expense', 3000000, 'makan', 'Makan', d(5, 10))
  ],
  budgets: { makan: 2000000, transport: 500000, belanja: 500000 },
  goals: [{ id: 'g', name: 'Laptop', icon: '💻', target: 10000000, saved: 2000000 }]
}
const a = analyze(state, now)
const ask = (q) => answer(q, state, a, now)

describe('Tanya Duitin', () => {
  it('mengenali niat utama', () => {
    expect(ask('bulan ini boros di mana?').intent).toBe('top')
    expect(ask('prediksi akhir bulan gimana').intent).toBe('forecast')
    expect(ask('tips hemat dong').intent).toBe('tips')
    expect(ask('kapan target tabunganku tercapai?').intent).toBe('goals')
    expect(ask('makan habis berapa?').intent).toBe('category')
    expect(ask('skor kesehatan keuanganku berapa').intent).toBe('score')
    expect(ask('asdfgh').intent).toBe('help')
  })

  it('pengeluaran terbesar diurutkan dengan persentase benar', () => {
    const t = ask('boros di mana').text
    expect(t.indexOf('Makan')).toBeLessThan(t.indexOf('Transport'))
    expect(t).toContain('67%') // 1jt dari 1,5jt
  })

  it('menilai kemampuan beli berdasar sisa budget', () => {
    // budget 3jt, terpakai 1,5jt, sisa 1,5jt, 22 hari tersisa → ±68rb/hari
    expect(ask('bisa beli kopi 20rb?').text).toMatch(/^Aman/)
    expect(ask('boleh beli sepatu 500rb?').text).toMatch(/^Bisa, tapi mepet/)
    const no = ask('bisa beli hp 3jt?').text
    expect(no).toMatch(/^Belum aman/)
    expect(no).toContain('Rp1.5jt') // kekurangan
  })

  it('kategori menyebut budget dan bulan lalu', () => {
    const t = ask('makan berapa').text
    expect(t).toContain('Rp1.000.000')
    expect(t).toContain('50%')
    expect(t).toContain('Rp3jt')
  })

  it('target memakai rata-rata surplus bulan lalu', () => {
    expect(monthlySurplus(state, a)).toBe(2000000)
    expect(ask('kapan target tercapai').text).toContain('±4 bulan')
  })

  it('tanpa data memberi arahan', () => {
    const empty = { transactions: [], budgets: {}, goals: [] }
    expect(answer('boros di mana', empty, analyze(empty, now), now).intent).toBe('nodata')
    expect(brief(empty, analyze(empty, now))).toMatch(/Catat transaksi pertamamu/)
  })

  it('ringkasan harian menyebut jatah harian dan kategori terbesar', () => {
    const b = brief(state, a)
    expect(b).toContain('aman jajan')
    expect(b).toContain('Makan & Minum')
  })
})

describe('kategori belajar dari kebiasaan', () => {
  const hist = [
    tx('a', 'expense', 50000, 'hiburan', 'Futsal bareng', d(1)),
    tx('b', 'expense', 60000, 'hiburan', 'Futsal', d(2)),
    tx('c', 'expense', 20000, 'makan', 'Seblak', d(3)),
    tx('d', 'expense', 25000, 'makan', 'Seblak level 5', d(4))
  ]
  it('tokenisasi membuang kata umum dan angka', () => {
    expect(tokens('Beli seblak 25rb tadi siang')).toEqual(['seblak'])
  })
  it('menebak kategori dari catatan lama', () => {
    const m = train(hist, 'expense')
    expect(predict(m, 'seblak')).toMatchObject({ cat: 'makan' })
    expect(predict(m, 'futsal malam').cat).toBe('hiburan')
    expect(predict(m, 'kata asing')).toBeNull()
  })
  it('hanya mengisi saat aturan kata kunci gagal', () => {
    const guess = smartCategorize({ type: 'expense', amount: 1, cat: 'lainnya', note: 'Seblak', date: d(5) }, hist)
    expect(guess.cat).toBe('makan')
    expect(guess.learned).toBeGreaterThan(55)
    const kept = { type: 'expense', amount: 1, cat: 'transport', note: 'Seblak', date: d(5) }
    expect(smartCategorize(kept, hist)).toBe(kept)
  })
})

describe('urungkan & cadangan', () => {
  it('transaksi dan target yang dihapus bisa dipulihkan', () => {
    let s = reducer(state, { type: 'remove', id: '2' })
    s = reducer(s, { type: 'restore', tx: state.transactions[1] })
    expect(s.transactions.find((t) => t.id === '2')).toBeTruthy()
    let g = reducer(state, { type: 'goal-remove', id: 'g' })
    g = reducer(g, { type: 'goal-restore', goal: state.goals[0] })
    expect(g.goals).toHaveLength(1)
  })
  it('validasi file cadangan', () => {
    expect(validBackup(state)).toBe(true)
    expect(validBackup({ transactions: [{ id: 1 }], budgets: {}, goals: [] })).toBe(false)
    expect(validBackup(null)).toBe(false)
    expect(validBackup({ transactions: [], budgets: null, goals: [] })).toBe(false)
  })
})
