import React, { useMemo, useState } from 'react'
import { parseQuick, catInfo, EXPENSE_CATS, INCOME_CATS, rp, today } from './logic'

export default function AddSheet({ onClose, onSave }) {
  const [text, setText] = useState('')
  const [manual, setManual] = useState({ type: 'expense', amount: '', cat: 'makan', note: '', date: today() })
  const parsed = useMemo(() => parseQuick(text), [text])

  const save = (tx) => { onSave(tx); onClose() }
  const cats = manual.type === 'income' ? INCOME_CATS : EXPENSE_CATS
  const setType = (type) => setManual({ ...manual, type, cat: type === 'income' ? 'gaji' : 'makan' })
  const manualOk = Number(manual.amount) > 0

  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <h2>Catat cepat ✨</h2>
        <input className="inp big" autoFocus value={text} onChange={(e) => setText(e.target.value)}
          placeholder='mis. "makan siang 35rb" atau "gaji 8jt"'
          onKeyDown={(e) => e.key === 'Enter' && parsed && save(parsed)} />
        {parsed ? (
          <div className="preview">
            <span className="chip" style={{ background: catInfo(parsed.type, parsed.cat).color + '33' }}>
              {catInfo(parsed.type, parsed.cat).icon} {catInfo(parsed.type, parsed.cat).label}
            </span>
            <b className={parsed.type === 'income' ? 'pos' : ''}>{parsed.type === 'income' ? '+' : '-'}{rp(parsed.amount)}</b>
            <small>{parsed.note} · {parsed.date}</small>
            <button className="btn" onClick={() => save(parsed)}>Simpan</button>
          </div>
        ) : (
          <small>Tulis nominal pakai rb / k / jt. Kategori terdeteksi otomatis.</small>
        )}

        <details>
          <summary>Atau isi manual</summary>
          <div className="form">
            <div className="seg">
              <button className={manual.type === 'expense' ? 'on' : ''} onClick={() => setType('expense')}>Pengeluaran</button>
              <button className={manual.type === 'income' ? 'on' : ''} onClick={() => setType('income')}>Pemasukan</button>
            </div>
            <input className="inp" inputMode="numeric" placeholder="Nominal (Rp)" value={manual.amount}
              onChange={(e) => setManual({ ...manual, amount: e.target.value.replace(/\D/g, '') })} />
            <select className="inp" value={manual.cat} onChange={(e) => setManual({ ...manual, cat: e.target.value })}>
              {Object.entries(cats).map(([id, c]) => <option key={id} value={id}>{c.icon} {c.label}</option>)}
            </select>
            <input className="inp" placeholder="Catatan" value={manual.note} onChange={(e) => setManual({ ...manual, note: e.target.value })} />
            <input className="inp" type="date" value={manual.date} onChange={(e) => setManual({ ...manual, date: e.target.value })} />
            <button className="btn" disabled={!manualOk}
              onClick={() => save({ ...manual, amount: Number(manual.amount), note: manual.note || catInfo(manual.type, manual.cat).label })}>
              Simpan
            </button>
          </div>
        </details>
      </div>
    </div>
  )
}
