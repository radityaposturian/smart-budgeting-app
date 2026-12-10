import React, { useCallback, useMemo, useRef, useState } from 'react'
import { useStore } from './store'
import { analyze, rp, monthName, dayLabel } from './logic'
import { history, shortMonth } from './longterm'
import { brief } from './advisor'
import { Ring, Bars, CountUp, Typewriter } from './ui'
import { confetti, haptic } from './fx'
import Transactions from './Transactions'
import AddSheet from './AddSheet'
import Budgets from './Budgets'
import Goals from './Goals'
import Assistant from './Assistant'
import Settings from './Settings'
import History from './History'
import Recap from './Recap'

const TABS = [
  { id: 'home', icon: '🏠', label: 'Home' },
  { id: 'tx', icon: '🧾', label: 'Transaksi' },
  { id: 'hist', icon: '📊', label: 'Riwayat' },
  { id: 'bud', icon: '🎯', label: 'Budget' },
  { id: 'goal', icon: '🐷', label: 'Tabungan' }
]

export default function App() {
  const [state, dispatch] = useStore()
  const [tab, setTab] = useState('home')
  const [sheet, setSheet] = useState(null) // 'add' | 'ask' | 'settings'
  const [toast, setToast] = useState(null)
  const [recap, setRecap] = useState(null)
  const timer = useRef(null)
  const a = useMemo(() => analyze(state), [state])

  const notify = useCallback((msg, undo) => {
    clearTimeout(timer.current)
    setToast({ msg, undo, id: Date.now() })
    timer.current = setTimeout(() => setToast(null), undo ? 5000 : 2600)
  }, [])

  const go = (id) => { haptic(8); setTab(id) }
  const onSave = (tx) => {
    dispatch({ type: 'add', tx })
    haptic(20)
    if (tx.type === 'income') confetti({ count: 70 })
    notify(`${tx.type === 'income' ? '💰' : '✅'} ${tx.note} ${tx.type === 'income' ? '+' : '-'}${rp(tx.amount, true)} tersimpan`)
  }

  return (
    <div className="app">
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
      <main className="screen" key={tab}>
        {tab === 'home' && <Home a={a} state={state} dispatch={dispatch} open={setSheet} />}
        {tab === 'tx' && <Transactions state={state} dispatch={dispatch} notify={notify} />}
        {tab === 'hist' && <History state={state} onRecap={setRecap} />}
        {tab === 'bud' && <Budgets a={a} state={state} dispatch={dispatch} />}
        {tab === 'goal' && <Goals state={state} dispatch={dispatch} notify={notify} />}
      </main>
      <button className="fab" aria-label="Tambah transaksi" onClick={() => { haptic(); setSheet('add') }}>+</button>
      {sheet === 'add' && <AddSheet history={state.transactions} onClose={() => setSheet(null)} onSave={onSave} />}
      {sheet === 'ask' && <Assistant state={state} a={a} onClose={() => setSheet(null)} onGoal={() => { setSheet(null); setTab('goal') }} />}
      {sheet === 'settings' && <Settings state={state} dispatch={dispatch} notify={notify} onClose={() => setSheet(null)} />}
      {recap && <Recap state={state} year={recap} onClose={() => setRecap(null)} />}
      {toast && (
        <div className="toast" key={toast.id} role="status">
          <span>{toast.msg}</span>
          {toast.undo && <button onClick={() => { toast.undo(); setToast(null); haptic() }}>Urungkan</button>}
        </div>
      )}
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
            <span>{t.icon}</span><small>{t.label}</small>
          </button>
        ))}
      </nav>
    </div>
  )
}

// Grafik pengeluaran: 7 hari terakhir, per hari bulan ini, atau per bulan (12 bulan).
function SpendChart({ a, state }) {
  const [mode, setMode] = useState('7')
  const year = useMemo(() => history(state, 12), [state])
  const view = {
    '7': { title: '7 hari terakhir', data: a.last7, from: dayLabel(a.last7[0].d), to: 'Hari ini' },
    'm': { title: 'Bulan ini, per hari', data: a.daily.slice(0, a.day), from: '1 ' + monthName(a.key).split(' ')[0].slice(0, 3), to: 'Hari ini' },
    'y': { title: '12 bulan terakhir', data: year.months.map((m) => ({ d: m.key, v: m.exp })), from: shortMonth(year.months[0].key), to: shortMonth(year.months.at(-1).key) }
  }[mode]
  const total = view.data.reduce((s, d) => s + d.v, 0)
  const avg = total / Math.max(1, view.data.length)
  return (
    <>
      <div className="row"><h2>{view.title}</h2><small>{rp(total, true)}</small></div>
      <div className="seg mini">
        {[['7', '7H'], ['m', 'Bulanan'], ['y', '1 Tahun']].map(([id, l]) => (
          <button key={id} className={mode === id ? 'on' : ''} onClick={() => { haptic(6); setMode(id) }}>{l}</button>
        ))}
      </div>
      <Bars key={mode} data={view.data} height={mode === '7' ? 64 : 80} />
      <div className="row axis"><small>{view.from}</small><small>rata-rata {rp(avg, true)}/{mode === 'y' ? 'bln' : 'hari'}</small><small>{view.to}</small></div>
    </>
  )
}

function Home({ a, state, dispatch, open }) {
  const used = a.limit ? a.spent / a.limit : 0
  const scoreTone = a.score == null ? '' : a.score >= 75 ? 'good' : a.score >= 50 ? 'warn' : 'bad'
  const text = useMemo(() => brief(state, a), [state, a])
  const money = (v) => rp(v, true)
  return (
    <>
      <header className="top">
        <div><small>{monthName(a.key)}</small><h1 className="logo">Duitin</h1></div>
        <div className="top-acts">
          <button className="icon-btn" aria-label="Data & cadangan" onClick={() => open('settings')}>⚙️</button>
          <div className={'score ' + scoreTone} title="Skor kesehatan keuangan" style={{ '--p': (a.score ?? 0) + '%' }}>
            <span>{a.score == null ? '—' : <CountUp value={a.score} format={Math.round} />}</span>
          </div>
        </div>
      </header>

      <button className="card ai-card" onClick={() => open('ask')}>
        <div className="row"><b><span className="spark">✦</span> Ringkasan AI hari ini</b><small>Tanya →</small></div>
        <p><Typewriter text={text} /></p>
      </button>

      <section className="card hero">
        <Ring value={used} glow>
          <small>Aman dibelanjakan / hari</small>
          <strong>{a.limit ? <CountUp value={a.safePerDay} format={money} /> : '—'}</strong>
          <small>{a.left} hari tersisa</small>
        </Ring>
        <div className="stats">
          <div><small>Pemasukan</small><b className="pos"><CountUp value={a.income} format={money} /></b></div>
          <div><small>Pengeluaran</small><b><CountUp value={a.spent} format={money} /></b></div>
          <div><small>Sisa budget</small><b className={a.remaining < 0 ? 'neg' : ''}>{a.limit ? <CountUp value={a.remaining} format={money} /> : '—'}</b></div>
        </div>
      </section>

      <section className="card">
        <SpendChart a={a} state={state} />
      </section>

      <section>
        <h2 className="pad">Insight pintar</h2>
        <div className="insights">
          {a.insights.map((i, k) => (
            <article key={k} className={'insight ' + i.tone} style={{ animationDelay: k * 70 + 'ms' }}>
              <span className="ic">{i.icon}</span>
              <div><b>{i.title}</b><p>{i.text}</p></div>
            </article>
          ))}
        </div>
      </section>

      {!state.transactions.length && (
        <section className="card center">
          <p>Belum ada data. Mau lihat Duitin beraksi?</p>
          <button className="btn" onClick={() => { dispatch({ type: 'demo' }); confetti({ count: 120 }) }}>✨ Muat data contoh</button>
        </section>
      )}
    </>
  )
}
