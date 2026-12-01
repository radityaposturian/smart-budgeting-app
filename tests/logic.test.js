import { describe, it, expect } from 'vitest'
import { parseQuick, analyze, rp, iso } from '../src/logic'

describe('parseQuick', () => {
  it('parses amount with rb suffix and detects category', () => {
    expect(parseQuick('makan siang 35rb')).toMatchObject({ amount: 35000, cat: 'makan', type: 'expense' })
  })
  it('parses jt as income when keyword is gaji', () => {
    expect(parseQuick('gaji 8jt')).toMatchObject({ amount: 8000000, cat: 'gaji', type: 'income' })
  })
  it('treats dot as thousand separator without a unit', () => {
    expect(parseQuick('makan 35.000').amount).toBe(35000)
  })
  it('accepts comma decimals with a unit', () => {
    expect(parseQuick('gaji 1,5jt').amount).toBe(1500000)
  })
  it('understands "kemarin"', () => {
    expect(parseQuick('grab 25k kemarin').date).toBe(iso(Date.now() - 864e5))
  })
  it('returns null without a number', () => {
    expect(parseQuick('beli kopi')).toBeNull()
    expect(parseQuick('')).toBeNull()
  })
})

describe('rp', () => {
  it('formats rupiah with id-ID separators', () => {
    expect(rp(1500000)).toBe('Rp1.500.000')
  })
  it('compacts large values', () => {
    expect(rp(2500000, true)).toBe('Rp2.5jt')
    expect(rp(35000, true)).toBe('Rp35rb')
  })
})

describe('analyze', () => {
  const now = new Date(2026, 11, 10) // 10 Des 2026: 31 hari, tersisa 22 hari termasuk hari ini
  const tx = (type, amount, cat, date) => ({ id: Math.random().toString(), type, amount, cat, note: cat, date })
  const state = {
    budgets: { makan: 1000000, transport: 500000 },
    goals: [],
    transactions: [
      tx('income', 5000000, 'gaji', '2026-12-01'),
      tx('expense', 400000, 'makan', '2026-12-03'),
      tx('expense', 200000, 'transport', '2026-12-05')
    ]
  }

  it('sums income, spent and remaining against total budget', () => {
    const a = analyze(state, now)
    expect(a.income).toBe(5000000)
    expect(a.spent).toBe(600000)
    expect(a.limit).toBe(1500000)
    expect(a.remaining).toBe(900000)
  })
  it('computes safe-to-spend per remaining day', () => {
    const a = analyze(state, now)
    expect(a.left).toBe(22)
    expect(a.safePerDay).toBeCloseTo(900000 / 22)
  })
  it('never reports a negative safe-to-spend', () => {
    const over = { ...state, transactions: [...state.transactions, tx('expense', 2000000, 'makan', '2026-12-08')] }
    expect(analyze(over, now).safePerDay).toBe(0)
  })
  it('flags categories that exceed their budget', () => {
    const over = { ...state, transactions: [...state.transactions, tx('expense', 900000, 'makan', '2026-12-08')] }
    const titles = analyze(over, now).insights.map((i) => i.title)
    expect(titles.some((t) => t.includes('lewat budget'))).toBe(true)
  })
  it('ignores other months', () => {
    const s = { ...state, transactions: [...state.transactions, tx('expense', 999999, 'makan', '2026-11-20')] }
    expect(analyze(s, now).spent).toBe(600000)
  })
  it('keeps score within 0..100', () => {
    const a = analyze(state, now)
    expect(a.score).toBeGreaterThanOrEqual(0)
    expect(a.score).toBeLessThanOrEqual(100)
  })
})
