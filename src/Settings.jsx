import React, { useRef, useState } from 'react'
import { today } from './logic'

// Cek bentuk file cadangan sebelum menimpa data.
export function validBackup(d) {
  return !!d && Array.isArray(d.transactions) && Array.isArray(d.goals) && typeof d.budgets === 'object' && d.budgets !== null &&
    d.transactions.every((t) => t && typeof t.id === 'string' && (t.type === 'income' || t.type === 'expense') &&
      Number.isFinite(t.amount) && typeof t.cat === 'string' && typeof t.note === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date))
}

export default function Settings({ state, dispatch, onClose, notify }) {
  const file = useRef(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ app: 'duitin', version: 1, ...state }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `duitin-backup-${today()}.json`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify('💾 Cadangan diunduh')
  }
  const importData = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const d = JSON.parse(await f.text())
      if (!validBackup(d)) throw new Error('format')
      const prev = state
      dispatch({ type: 'import', data: { transactions: d.transactions, budgets: d.budgets, goals: d.goals } })
      notify(`✅ ${d.transactions.length} transaksi dipulihkan`, () => dispatch({ type: 'import', data: prev }))
      onClose()
    } catch { notify('⚠️ File bukan cadangan Duitin yang valid') }
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <h2>Data & cadangan</h2>
        <small>Datamu cuma ada di perangkat ini. Unduh cadangan rutin supaya aman kalau ganti HP atau data browser terhapus.</small>
        <button className="btn" onClick={exportData}>💾 Unduh cadangan (.json)</button>
        <button className="btn ghost" onClick={() => file.current?.click()}>📂 Pulihkan dari cadangan</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={importData} />
        {!confirmReset
          ? <button className="btn ghost danger" onClick={() => setConfirmReset(true)}>🗑️ Hapus semua data</button>
          : <button className="btn danger" onClick={() => {
              const prev = state
              dispatch({ type: 'reset' }); onClose()
              notify('Semua data dihapus', () => dispatch({ type: 'import', data: prev }))
            }}>Yakin? Tekan lagi untuk hapus</button>}
      </div>
    </div>
  )
}
