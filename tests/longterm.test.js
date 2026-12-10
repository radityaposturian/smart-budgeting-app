import { describe, it, expect } from 'vitest'
import { iso, analyze, demoData } from '../src/logic'
import { history, yearRecap, yearsWithData, shortMonth } from '../src/longterm'
import { answer } from '../src/advisor'
import { fmtThousands } from '../src/ui'

const now = new Date(2026, 11, 10)
const t = (id, type, amount, cat, note, y, m, d) => ({ id, type, amount, cat, note, date: iso(new Date(y, m, d)) })
const state = {
  budgets: {}, goals: [],
  transactions: [
    t('a', 'income', 5000000, 'gaji', 'Gaji', 2024, 11, 1),
    t('b', 'expense', 4000000, 'makan', 'Makan', 2024, 11, 5),
    t('c', 'income', 6000000, 'gaji', 'Gaji', 2025, 5, 1),
    t('d', 'expense', 2000000, 'belanja', 'Laptop bekas', 2025, 5, 9),
    t('e', 'expense', 500000, 'makan', 'Makan', 2025, 6, 2),
    t('f', 'income', 7000000, 'gaji', 'Gaji', 2026, 11, 1),
    t('g', 'expense', 1000000, 'makan', 'Makan', 2026, 11, 3)
  ]
}

describe('riwayat jangka panjang', () => {
  it('rentang 1 tahun = 12 bulan berakhir bulan ini', () => {
    const h = history(state, 12, now)
    expect(h.months).toHaveLength(12)
    expect(h.months[0].key).toBe('2026-01')
    expect(h.months.at(-1).key).toBe('2026-12')
    expect(h.net).toBe(6000000)
  })
  it('rentang 3 tahun & semua mencakup data lama', () => {
    expect(history(state, 36, now).months).toHaveLength(36)
    const all = history(state, 0, now)
    expect(all.months[0].key).toBe('2024-12')
    expect(all.inc).toBe(18000000)
    expect(all.exp).toBe(7500000)
    expect(all.cumulative.at(-1)).toBe(10500000)
    expect(all.biggest.id).toBe('b')
  })
  it('ringkasan per tahun, terbaru di atas, dengan perubahan vs tahun lalu', () => {
    const ys = history(state, 0, now).years
    expect(ys.map((y) => y.year)).toEqual(['2026', '2025', '2024'])
    expect(ys[1].net).toBe(3500000)
    expect(ys[1].top[0]).toBe('belanja')
    expect(ys[2].change).toBeNull()
  })
  it('rekor bulan terhemat & terboros', () => {
    const h = history(state, 0, now)
    expect(h.best.key).toBe('2026-12')
    expect(h.worst.key).toBe('2024-12')
  })
  it('recap tahunan', () => {
    const r = yearRecap(state, '2025')
    expect(r).toMatchObject({ inc: 6000000, exp: 2500000, net: 3500000, count: 3, days: 2 })
    expect(r.fav[0]).toBe('Laptop bekas')
    expect(r.biggest.id).toBe('d')
    expect(yearsWithData(state)).toEqual(['2026', '2025', '2024'])
  })
  it('asisten menjawab pertanyaan tahunan', () => {
    const a = analyze(state, now)
    const r = answer('tahun lalu gimana?', state, a, now)
    expect(r.intent).toBe('year')
    expect(r.text).toContain('Tahun 2025')
    expect(answer('2019 gimana', state, a, now).text).toContain('Belum ada catatan')
  })
  it('format bulan pendek & pemisah ribuan', () => {
    expect(shortMonth('2025-07')).toBe('Jul 25')
    expect(fmtThousands('300000')).toBe('300.000')
    expect(fmtThousands('3000000')).toBe('3.000.000')
    expect(fmtThousands('')).toBe('')
  })
  it('data contoh berisi riwayat ±3 tahun', () => {
    const d = demoData()
    expect(yearsWithData(d).length).toBeGreaterThanOrEqual(3)
    expect(history(d, 36).activeMonths).toBe(36)
  })
})
