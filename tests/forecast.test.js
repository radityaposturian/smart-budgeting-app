import { describe, it, expect } from 'vitest'
import { analyze, demoData, today } from '../src/logic'

const tx = (type, amount, cat, date, note = cat) => ({ id: Math.random().toString(), type, amount, cat, note, date })

describe('forecast (#7)', () => {
  const budgets = { makan: 2000000, tagihan: 3000000, transport: 1300000 } // total 6.3jt

  it('does not extrapolate fixed bills paid on day 1 across the whole month', () => {
    const now = new Date(2026, 11, 1) // tanggal 1, 31 hari
    const s = {
      budgets, goals: [],
      transactions: [tx('expense', 1500000, 'tagihan', '2026-12-01', 'Kos'), tx('expense', 30000, 'makan', '2026-12-01')]
    }
    const a = analyze(s, now)
    // 1,53jt terpakai + 30rb/hari variabel x 30 hari sisa = 2,43jt
    expect(a.forecast).toBeCloseTo(1530000 + 30000 * 30)
    expect(a.forecast).toBeLessThan(a.limit)
    expect(a.insights.map((i) => i.title)).not.toContain('Prediksi boncos')
  })

  it('projects only variable spending over the remaining days mid-month', () => {
    const now = new Date(2026, 11, 15)
    const s = { budgets, goals: [], transactions: [tx('expense', 2000000, 'tagihan', '2026-12-02', 'Kos')] }
    for (let d = 1; d <= 15; d++) s.transactions.push(tx('expense', 100000, 'makan', `2026-12-${String(d).padStart(2, '0')}`))
    const a = analyze(s, now)
    expect(a.forecast).toBeCloseTo(3500000 + 100000 * 16) // spent + rata-rata variabel x 16 hari tersisa
  })

  it('treats subscriptions that repeat across months as fixed', () => {
    const now = new Date(2026, 11, 3)
    const s = {
      budgets, goals: [],
      transactions: [
        tx('expense', 186000, 'hiburan', '2026-11-03', 'Netflix'),
        tx('expense', 186000, 'hiburan', '2026-12-03', 'Netflix'),
        tx('expense', 50000, 'makan', '2026-12-03')
      ]
    }
    expect(analyze(s, now).forecast).toBeCloseTo(236000 + (50000 / 3) * 28)
  })

  it('still warns when variable spending really is too high', () => {
    const now = new Date(2026, 11, 10)
    const s = { budgets, goals: [], transactions: [] }
    for (let d = 1; d <= 10; d++) s.transactions.push(tx('expense', 400000, 'makan', `2026-12-${String(d).padStart(2, '0')}`))
    expect(analyze(s, now).insights.map((i) => i.title)).toContain('Prediksi boncos')
  })

  it('never forecasts below what is already spent', () => {
    const now = new Date(2026, 11, 31)
    const s = { budgets, goals: [], transactions: [tx('expense', 500000, 'tagihan', '2026-12-31', 'Pajak')] }
    expect(analyze(s, now).forecast).toBeGreaterThanOrEqual(500000)
  })
})

describe('health score with no data (#7)', () => {
  it('is null instead of a made-up number', () => {
    expect(analyze({ transactions: [], budgets: {}, goals: [] }).score).toBeNull()
  })
})

describe('demo data (#7)', () => {
  it('contains no future-dated transactions', () => {
    const t = today()
    expect(demoData().transactions.every((x) => x.date <= t)).toBe(true)
  })
})

describe('insights on an empty month (#7)', () => {
  it('always shows at least one insight', () => {
    const s = { budgets: { makan: 1000000 }, goals: [], transactions: [] }
    expect(analyze(s, new Date(2026, 11, 1)).insights.length).toBeGreaterThan(0)
  })
})
