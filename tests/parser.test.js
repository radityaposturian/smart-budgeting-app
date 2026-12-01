import { describe, it, expect } from 'vitest'
import { parseQuick } from '../src/logic'

// Regression untuk issue #1: titik desimal dengan satuan
describe('amount with unit (#1)', () => {
  it.each([
    ['gaji 1.5jt', 1500000],
    ['gaji 1,5jt', 1500000],
    ['gaji 2jt', 2000000],
    ['makan 35.000', 35000],
    ['bayar kos 1.500rb', 1500000],
    ['kopi 12.5k', 12500],
    ['makan 35rb', 35000],
    ['gaji 8 juta', 8000000]
  ])('%s -> %i', (text, amount) => {
    expect(parseQuick(text).amount).toBe(amount)
  })
})

// Regression untuk issue #2: angka pertama tidak boleh otomatis menang
describe('picks the right number (#2)', () => {
  it('prefers the number that has a unit', () => {
    expect(parseQuick('kos 2 bulan 1jt').amount).toBe(1000000)
  })
  it('prefers the number that has a unit even when it comes first', () => {
    expect(parseQuick('bensin 50rb 2 hari').amount).toBe(50000)
  })
  it('without any unit, takes the largest number', () => {
    expect(parseQuick('makan 2 porsi 70.000').amount).toBe(70000)
  })
  it('does not leave the amount text in the note', () => {
    expect(parseQuick('kos 2 bulan 1jt').note).not.toMatch(/1jt/i)
  })
})

// Regression untuk issue #3: keyword harus cocok per kata, bukan substring
describe('category keyword matching (#3)', () => {
  it.each([
    ['kursus ukulele 150rb', 'pendidikan'],
    ['beli airpods 35rb', 'belanja'],
    ['makan siang 35rb', 'makan'],
    ['makanan kucing 40rb', 'makan'],
    ['rs mitra 300rb', 'kesehatan'],
    ['bayar air 80rb', 'tagihan'],
    ['grab 25k', 'transport'],
    ['xyz 10rb', 'lainnya']
  ])('%s -> %s', (text, cat) => {
    expect(parseQuick(text).cat).toBe(cat)
  })
  it('short keywords must not match inside longer words', () => {
    expect(parseQuick('pers 10rb').cat).toBe('lainnya')
    expect(parseQuick('kontras 10rb').cat).toBe('lainnya')
  })
})
