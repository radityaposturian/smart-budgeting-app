import React, { useEffect, useMemo, useState } from 'react'
import { EXPENSE_CATS, rp, dayLabel } from './logic'
import { yearRecap, shortMonth } from './longterm'
import { CountUp } from './ui'
import { confetti, haptic } from './fx'

const DUR = 4800
const money = (v) => rp(v, true)

function persona(r) {
  if (r.rate >= 0.3) return { icon: '🦉', name: 'Si Penabung Ulung', text: 'Lebih dari 30% pemasukanmu berhasil diamankan. Mantap!' }
  if (r.rate >= 0.1) return { icon: '⚖️', name: 'Si Seimbang', text: 'Belanja jalan, tabungan juga jalan. Tinggal naikkan sedikit lagi.' }
  if (r.rate >= 0) return { icon: '🎈', name: 'Si Pas-pasan', text: 'Hampir semua uang terpakai. Tahun depan coba sisihkan 10% di awal bulan.' }
  return { icon: '🔥', name: 'Si Royal', text: 'Pengeluaran lewat pemasukan. Saatnya atur budget lebih ketat.' }
}

export default function Recap({ state, year, onClose }) {
  const r = useMemo(() => yearRecap(state, year), [state, year])
  const p = persona(r)
  const slides = [
    { bg: 's1', body: <><div className="big-emoji">🎬</div><small>Duitin Recap</small><h1 className="huge">{year}</h1><p>Setahun perjalanan uangmu, dirangkum dalam beberapa detik.</p></> },
    { bg: 's2', body: <><div className="big-emoji">💰</div><p>Sepanjang {year}, uang yang masuk</p><h1 className="huge"><CountUp value={r.inc} format={money} duration={1600} /></h1><p>dari {r.count} transaksi yang kamu catat.</p></> },
    { bg: 's3', body: <><div className="big-emoji">💸</div><p>Dan yang keluar</p><h1 className="huge"><CountUp value={r.exp} format={money} duration={1600} /></h1><p>tersebar di {r.days} hari belanja.</p></> },
    { bg: 's4', body: <><p>Top 3 tempat uangmu pergi</p>
      <div className="podium">{r.cats.slice(0, 3).map(([c, v], i) => (
        <div key={c} className="pod" style={{ animationDelay: 300 + i * 250 + 'ms' }}>
          <span className="rank">#{i + 1}</span><span className="pi">{EXPENSE_CATS[c]?.icon}</span>
          <div><b>{EXPENSE_CATS[c]?.label}</b><small>{money(v)} · {Math.round((v / r.exp) * 100)}%</small></div>
        </div>))}</div></> },
    r.fav && { bg: 's5', body: <><div className="big-emoji">🔁</div><p>Kebiasaan paling sering</p><h1 className="huge sm">{r.fav[0]}</h1><p>{r.fav[1]}× dalam setahun. Hampir jadi ritual!</p></> },
    r.best && { bg: 's6', body: <><p>Bulan terbaikmu</p><h1 className="huge sm">🏆 {shortMonth(r.best.key)}</h1><p>sisa {money(r.best.net)}.</p>
      {r.worst && <><p className="mt">Bulan paling boros</p><h1 className="huge xs">💸 {shortMonth(r.worst.key)}</h1><p>keluar {money(r.worst.exp)}.</p></>}</> },
    r.biggest && { bg: 's7', body: <><div className="big-emoji">🧾</div><p>Transaksi terbesar</p><h1 className="huge"><CountUp value={r.biggest.amount} format={money} /></h1><p>{r.biggest.note} · {dayLabel(r.biggest.date)}</p></> },
    { bg: 's8', final: true, body: <><div className="big-emoji">{p.icon}</div><small>Tipe kamu tahun {year}</small><h1 className="huge sm">{p.name}</h1>
      <p>Ditabung <b><CountUp value={r.net} format={money} /></b> ({Math.round(r.rate * 100)}% dari pemasukan)</p><p>{p.text}</p></> }
  ].filter(Boolean)

  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const last = i === slides.length - 1
  useEffect(() => {
    if (slides[i].final) { confetti({ count: 180, power: 1.3 }); haptic([30, 50, 30]) }
    if (paused || last) return
    const t = setTimeout(() => setI((x) => x + 1), DUR)
    return () => clearTimeout(t)
  }, [i, paused])

  const go = (d) => { haptic(6); setI((x) => Math.max(0, Math.min(slides.length - 1, x + d))) }
  const share = async () => {
    const text = `Duitin Recap ${year}: masuk ${money(r.inc)}, keluar ${money(r.exp)}, ditabung ${money(r.net)} (${Math.round(r.rate * 100)}%). Aku ${p.name} ${p.icon}`
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); alert('Ringkasan disalin!') } } catch {}
  }

  return (
    <div className={'recap ' + slides[i].bg} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)}>
      <div className="bars-top">
        {slides.map((_, k) => <i key={k} className={k < i ? 'done' : k === i ? (paused || last ? 'now hold' : 'now') : ''} style={{ '--dur': DUR + 'ms' }} />)}
      </div>
      <button className="x close" aria-label="Tutup recap" onClick={onClose}>×</button>
      <div className="tap left" onClick={() => go(-1)} />
      <div className="tap right" onClick={() => go(1)} />
      <div className="slide" key={i}>{slides[i].body}
        {last && <div className="acts center-acts"><button className="btn" onClick={share}>📤 Bagikan</button><button className="btn ghost" onClick={onClose}>Selesai</button></div>}
      </div>
    </div>
  )
}
