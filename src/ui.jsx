import React from 'react'

export function Ring({ value, size = 168, stroke = 14, children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, value))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7c5cff" /><stop offset="1" stopColor="#19d3a2" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#rg)" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  )
}

export function Bars({ data, height = 64 }) {
  const max = Math.max(1, ...data.map((d) => d.v))
  return (
    <div className="bars" style={{ height }}>
      {data.map((d, i) => (
        <div key={d.d} className={'bar' + (i === data.length - 1 ? ' last' : '')}
          title={d.d} style={{ height: Math.max(4, (d.v / max) * 100) + '%' }} />
      ))}
    </div>
  )
}
