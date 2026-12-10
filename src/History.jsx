import React, { useMemo, useState } from 'react'
import { EXPENSE_CATS, rp, dayLabel } from './logic'
import { history, RANGES, shortMonth } from './longterm'
import { CountUp } from './ui'
import { haptic } from './fx'

const pct = (v) => (v == null ? '—' : (v > 0 ? '+' : '') + Math.round(v * 100) + '%')
const money = (v) => rp(v, true)

export default function History({ state, onRecap }) {
  const [range, setRange] = useState(12)
  const [sel, setSel] = useState(null)
  const h = useMemo(() => history(state, range), [state, range])
  const month = sel != null ? h.months[sel] : null

  if (!state.transactions.length)
    return (<><header className="top"><h1>Riwayat</h1></header>
      <p className="empty">Belum ada riwayat. Catat transaksi atau muat data contoh di Home untuk melihat tren bertahun-tahun.</p></>)

  return (
    <>
      <header className="top"><div><small>Jangka panjang</small><h1>Riwayat</h1></div></header>
      <div className="seg">
        {RANGES.map((r) => (
          <button key={r.id} className={range === r.id ? 'on' : ''} onClick={() => { haptic(8); setRange(r.id); setSel(null) }}>{r.label}</button>
        ))}
      </div>

      <section className="card hist-hero" key={'hero' + range}>
        <small>Total ditabung · {h.months.length} bulan</small>
        <strong className={h.net < 0 ? 'neg' : 'grad-txt'}><CountUp value={h.net} format={money} duration={1200} /></strong>
        <div className="stats">
          <div><small>Pemasukan</small><b className="pos"><CountUp value={h.inc} format={money} /></b></div>
          <div><small>Pengeluaran</small><b><CountUp value={h.exp} format={money} /></b></div>
          <div><small>Rasio tabung</small><b><CountUp value={h.rate * 100} format={(v) => Math.round(v) + '%'} /></b></div>
        </div>
      </section>

      <section className="card">
        <div className="row"><h2>Arus kas per bulan</h2>
          <small className="legend"><i className="lg-in" />Masuk <i className="lg-out" />Keluar</small></div>
        <CashChart months={h.months} sel={sel} onSel={(i) => { haptic(6); setSel(i === sel ? null : i) }} />
        {month ? (
          <div className="month-pop pop" key={month.key}>
            <b>{shortMonth(month.key)}</b>
            <span className="pos">+{money(month.inc)}</span>
            <span>-{money(month.exp)}</span>
            <span className={month.net < 0 ? 'neg' : 'pos'}>= {month.net < 0 ? '' : '+'}{money(month.net)}</span>
          </div>
        ) : <small>Ketuk batang untuk lihat detail bulan.</small>}
      </section>

      <section className="card">
        <div className="row"><h2>Pertumbuhan tabungan</h2><small>{money(h.cumulative.at(-1) || 0)}</small></div>
        <Growth values={h.cumulative} key={'g' + range} />
      </section>

      <section>
        <h2 className="pad">Rekor</h2>
        <div className="records">
          <Rec icon="🏆" label="Bulan terhemat" v={h.best && shortMonth(h.best.key)} sub={h.best && `sisa ${money(h.best.net)}`} />
          <Rec icon="💸" label="Bulan terboros" v={h.worst && shortMonth(h.worst.key)} sub={h.worst && `keluar ${money(h.worst.exp)}`} />
          <Rec icon="🧾" label="Transaksi terbesar" v={h.biggest && money(h.biggest.amount)} sub={h.biggest && `${h.biggest.note} · ${dayLabel(h.biggest.date)}`} />
          <Rec icon="🔥" label="Bulan surplus beruntun" v={h.streak + ' bulan'} sub="sampai bulan ini" />
          <Rec icon="📆" label="Rata-rata keluar" v={money(h.avgExp) + '/bln'} sub={`${h.activeMonths} bulan aktif`} />
          <Rec icon={h.trend > 0 ? '📈' : '📉'} label="Tren pengeluaran" v={pct(h.trend)} sub="paruh akhir vs awal" tone={h.trend > 0.05 ? 'bad' : h.trend < -0.05 ? 'good' : ''} />
        </div>
      </section>

      <section className="card">
        <h2>Ke mana uangmu pergi</h2>
        <CatShare byCat={h.byCat} total={h.exp} />
      </section>

      <section>
        <h2 className="pad">Per tahun</h2>
        <div className="years">
          {h.years.map((y, i) => (
            <article className="card year" key={y.year} style={{ animationDelay: i * 80 + 'ms' }}>
              <div className="row">
                <h2 className="yr">{y.year}</h2>
                <button className="pill shine" onClick={() => onRecap(y.year)}>🎬 Recap</button>
              </div>
              <div className="stats left">
                <div><small>Masuk</small><b className="pos">{money(y.inc)}</b></div>
                <div><small>Keluar</small><b>{money(y.exp)}</b></div>
                <div><small>Ditabung</small><b className={y.net < 0 ? 'neg' : ''}>{money(y.net)}</b></div>
              </div>
              <small>
                {y.top && <>Terbesar {EXPENSE_CATS[y.top[0]]?.icon} {EXPENSE_CATS[y.top[0]]?.label} · </>}
                Rata-rata {money(y.avgExp)}/bln
                {y.change != null && <span className={y.change > 0 ? 'neg' : 'pos'}> · {pct(y.change)} vs {+y.year - 1}</span>}
                {y.months < 12 && <> · {y.months} bln tercatat</>}
              </small>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

function Rec({ icon, label, v, sub, tone = '' }) {
  return (
    <div className={'rec ' + tone}>
      <span className="ic">{icon}</span><small>{label}</small>
      <b>{v || '—'}</b>{sub && <small className="sub">{sub}</small>}
    </div>
  )
}

function CashChart({ months, sel, onSel }) {
  const W = 340, H = 130, n = months.length
  const max = Math.max(1, ...months.map((m) => Math.max(m.inc, m.exp)))
  const slot = W / n, bw = Math.max(1.5, slot * 0.36)
  const step = n > 24 ? 12 : n > 12 ? 6 : 3
  return (
    <svg className="cash" viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label="Grafik pemasukan dan pengeluaran per bulan">
      <defs>
        <linearGradient id="gin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#19d3a2" /><stop offset="1" stopColor="#19d3a255" /></linearGradient>
        <linearGradient id="gout" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a48bff" /><stop offset="1" stopColor="#7c5cff44" /></linearGradient>
      </defs>
      {months.map((m, i) => {
        const x = i * slot + slot / 2
        const hi = (m.inc / max) * H, ho = (m.exp / max) * H
        return (
          <g key={m.key} className={'mb' + (sel === i ? ' on' : sel != null ? ' dim' : '')} onClick={() => onSel(i)} style={{ '--d': i * 18 + 'ms' }}>
            <rect x={i * slot} y="0" width={slot} height={H} fill="transparent" />
            <rect className="grow" x={x - bw - 0.5} y={H - hi} width={bw} height={hi} rx={Math.min(3, bw / 2)} fill="url(#gin)" />
            <rect className="grow" x={x + 0.5} y={H - ho} width={bw} height={ho} rx={Math.min(3, bw / 2)} fill="url(#gout)" />
            {(n - 1 - i) % step === 0 && <text x={x} y={H + 13} textAnchor="middle">{shortMonth(m.key)}</text>}
          </g>
        )
      })}
    </svg>
  )
}

function Growth({ values }) {
  const W = 340, H = 120, n = values.length
  if (n < 2) return <small>Butuh minimal 2 bulan data.</small>
  const lo = Math.min(0, ...values), hi = Math.max(1, ...values)
  const X = (i) => (i / (n - 1)) * W, Y = (v) => H - ((v - lo) / (hi - lo)) * (H - 8) - 4
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')
  const area = `${line}L${W},${H}L0,${H}Z`
  return (
    <svg className="growth" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Grafik akumulasi tabungan">
      <defs>
        <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#19d3a2" stopOpacity=".45" /><stop offset="1" stopColor="#19d3a2" stopOpacity="0" /></linearGradient>
        <linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7c5cff" /><stop offset="1" stopColor="#19d3a2" /></linearGradient>
      </defs>
      {lo < 0 && <line x1="0" x2={W} y1={Y(0)} y2={Y(0)} stroke="var(--line)" strokeDasharray="4 4" />}
      <path className="area" d={area} fill="url(#ga)" />
      <path className="line" d={line} fill="none" stroke="url(#gl)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
      <circle className="end" cx={X(n - 1)} cy={Y(values[n - 1])} r="5" fill="#19d3a2" />
    </svg>
  )
}

function CatShare({ byCat, total }) {
  const rows = Object.entries(byCat).sort((a, b) => b[1] - a[1])
  if (!rows.length) return <small>Belum ada pengeluaran.</small>
  return (
    <div className="share">
      <div className="stack">
        {rows.map(([c, v], i) => (
          <i key={c} style={{ width: (v / total) * 100 + '%', background: EXPENSE_CATS[c]?.color, animationDelay: i * 60 + 'ms' }} title={EXPENSE_CATS[c]?.label} />
        ))}
      </div>
      {rows.map(([c, v]) => (
        <div className="row share-row" key={c}>
          <span><span className="dot sm" style={{ background: (EXPENSE_CATS[c]?.color || '#888') + '33' }}>{EXPENSE_CATS[c]?.icon}</span>{EXPENSE_CATS[c]?.label}</span>
          <small><b>{Math.round((v / total) * 100)}%</b> · {money(v)}</small>
        </div>
      ))}
    </div>
  )
}
