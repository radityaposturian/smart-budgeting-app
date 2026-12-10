import React, { useMemo, useState } from 'react'
import { parseQuick, catInfo, EXPENSE_CATS, INCOME_CATS, rp, today } from './logic'
import { smartCategorize } from './ml'
import { useVoice, MicButton, MoneyInput } from './ui'

export default function AddSheet({ onClose, onSave, history = [] }) {
  const [text, setText] = useState('')
  const [catOverride, setCatOverride] = useState(null)
  const [manual, setManual] = useState({ type: 'expense', amount: '', cat: 'makan', note: '', date: today() })
  const voice = useVoice((t) => { setText(t); setCatOverride(null) })
  const parsed = useMemo(() => smartCategorize(parseQuick(text), history), [text, history])
  const final = parsed && (catOverride ? { ...parsed, cat: catOverride, learned: undefined } : parsed)

  const save = (tx) => { const { learned, ...clean } = tx; onSave(clean); onClose() }
  const cats = manual.type === 'income' ? INCOME_CATS : EXPENSE_CATS
  const setType = (type) => setManual({ ...manual, type, cat: type === 'income' ? 'gaji' : 'makan' })
  const manualOk = Number(manual.amount) > 0

  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <h2>Catat cepat ✨</h2>
        <div className="ask">
          <input className="inp big" autoFocus value={text} onChange={(e) => { setText(e.target.value); setCatOverride(null) }}
            placeholder={voice.on ? 'Mendengarkan… ucapkan "makan siang 35 ribu"' : 'mis. "makan siang 35rb" atau "gaji 8jt"'}
            onKeyDown={(e) => e.key === 'Enter' && final && save(final)} />
          <MicButton voice={voice} />
        </div>
        {final ? (
          <div className="preview pop" key={final.type + final.cat + final.amount}>
            <label className="chip pick" style={{ background: catInfo(final.type, final.cat).color + '33' }}>
              {catInfo(final.type, final.cat).icon} {catInfo(final.type, final.cat).label} ▾
              <select aria-label="Ganti kategori" value={final.cat} onChange={(e) => setCatOverride(e.target.value)}>
                {Object.entries(final.type === 'income' ? INCOME_CATS : EXPENSE_CATS).map(([id, c]) =>
                  <option key={id} value={id}>{c.icon} {c.label}</option>)}
              </select>
            </label>
            {final.learned && <small className="learned">🧠 Ditebak dari kebiasaanmu ({final.learned}% yakin)</small>}
            <b className={final.type === 'income' ? 'pos' : ''}>{final.type === 'income' ? '+' : '-'}{rp(final.amount)}</b>
            <small>{final.note} · {final.date}</small>
            <button className="btn" onClick={() => save(final)}>Simpan</button>
          </div>
        ) : (
          <small>Tulis atau ucapkan nominal pakai rb / k / jt. Kategori terdeteksi otomatis, dan Duitin belajar dari koreksimu.</small>
        )}

        <details>
          <summary>Atau isi manual</summary>
          <div className="form">
            <div className="seg">
              <button className={manual.type === 'expense' ? 'on' : ''} onClick={() => setType('expense')}>Pengeluaran</button>
              <button className={manual.type === 'income' ? 'on' : ''} onClick={() => setType('income')}>Pemasukan</button>
            </div>
            <MoneyInput placeholder="Nominal" value={manual.amount} onChange={(v) => setManual({ ...manual, amount: v })} />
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
