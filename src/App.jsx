import React, { useMemo, useState } from 'react'
import { useStore } from './store'
import { analyze, rp, monthName } from './logic'
import { Ring, Bars } from './ui'
import Transactions from './Transactions'
import AddSheet from './AddSheet'
import Budgets from './Budgets'
import Goals from './Goals'

const TABS = [
  { id: 'home', icon: '🏠', label: 'Home' },
  { id: 'tx', icon: '🧾', label: 'Transaksi' },
  { id: 'bud', icon: '🎯', label: 'Budget' },
  { id: 'goal', icon: '🐷', label: 'Tabungan' }
]

export default function App() {
  const [state, dispatch] = useStore()
  const [tab, setTab] = useState('home')
  const [adding, setAdding] = useState(false)
  const a = useMemo(() => analyze(state), [state])

  return (
    <div className="app">
      <main className="screen">
        {tab === 'home' && <Home a={a} state={state} dispatch={dispatch} />}
        {tab === 'tx' && <Transactions state={state} dispatch={dispatch} />}
        {tab === 'bud' && <Budgets a={a} state={state} dispatch={dispatch} />}
        {tab === 'goal' && <Goals state={state} dispatch={dispatch} />}
      </main>
      <button className="fab" aria-label="Tambah transaksi" onClick={() => setAdding(true)}>+</button>
      {adding && <AddSheet onClose={() => setAdding(false)} onSave={(tx) => dispatch({ type: 'add', tx })} />}
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span>{t.icon}</span><small>{t.label}</small>
          </button>
        ))}
      </nav>
    </div>
  )
}

function Home({ a, state, dispatch }) {
  const used = a.limit ? a.spent / a.limit : 0
  const scoreTone = a.score == null ? '' : a.score >= 75 ? 'good' : a.score >= 50 ? 'warn' : 'bad'
  return (
    <>
      <header className="top">
        <div><small>{monthName(a.key)}</small><h1>Duitin</h1></div>
        <div className={'score ' + scoreTone} title="Skor kesehatan keuangan">{a.score ?? '—'}</div>
      </header>

      <section className="card hero">
        <Ring value={used}>
          <small>Aman dibelanjakan / hari</small>
          <strong>{a.limit ? rp(a.safePerDay, true) : '—'}</strong>
          <small>{a.left} hari tersisa</small>
        </Ring>
        <div className="stats">
          <div><small>Pemasukan</small><b className="pos">{rp(a.income, true)}</b></div>
          <div><small>Pengeluaran</small><b>{rp(a.spent, true)}</b></div>
          <div><small>Sisa budget</small><b className={a.remaining < 0 ? 'neg' : ''}>{a.limit ? rp(a.remaining, true) : '—'}</b></div>
        </div>
      </section>

      <section className="card">
        <div className="row"><h2>7 hari terakhir</h2><small>{rp(a.last7.reduce((s, d) => s + d.v, 0), true)}</small></div>
        <Bars data={a.last7} />
      </section>

      <section>
        <h2 className="pad">Insight pintar</h2>
        <div className="insights">
          {a.insights.map((i, k) => (
            <article key={k} className={'insight ' + i.tone}>
              <span className="ic">{i.icon}</span>
              <div><b>{i.title}</b><p>{i.text}</p></div>
            </article>
          ))}
        </div>
      </section>

      {!state.transactions.length && (
        <section className="card center">
          <p>Belum ada data. Mau lihat Duitin beraksi?</p>
          <button className="btn" onClick={() => dispatch({ type: 'demo' })}>✨ Muat data contoh</button>
        </section>
      )}
    </>
  )
}
