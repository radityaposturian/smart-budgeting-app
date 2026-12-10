import React, { useEffect, useRef, useState } from 'react'
import { reducedMotion } from './fx'

export function Ring({ value, size = 168, stroke = 14, children, glow = false }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, value))
  // mulai dari 0 lalu animasi ke nilai sebenarnya
  const [shown, setShown] = useState(0)
  useEffect(() => { const id = requestAnimationFrame(() => setShown(pct)); return () => cancelAnimationFrame(id) }, [pct])
  const id = useRef('rg' + Math.random().toString(36).slice(2, 7)).current
  return (
    <div className={'ring' + (glow ? ' glow' : '')} style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7c5cff" /><stop offset="1" stopColor="#19d3a2" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - shown)}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  )
}

export function Bars({ data, height = 64 }) {
  const max = Math.max(1, ...data.map((d) => d.v))
  const [ready, setReady] = useState(false)
  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id) }, [])
  return (
    <div className="bars" style={{ height }}>
      {data.map((d, i) => (
        <div key={d.d} className={'bar' + (i === data.length - 1 ? ' last' : '')}
          title={d.d} style={{ height: ready ? Math.max(4, (d.v / max) * 100) + '%' : '4%', transitionDelay: i * 50 + 'ms' }} />
      ))}
    </div>
  )
}

// Angka yang "berhitung" naik ke nilai barunya.
export function CountUp({ value, format = (v) => v, duration = 900 }) {
  const [v, setV] = useState(reducedMotion() ? value : 0)
  const from = useRef(v)
  useEffect(() => {
    if (reducedMotion()) { setV(value); return }
    const start = performance.now(), a = from.current, b = value
    let id
    const step = (t) => {
      const k = Math.min(1, (t - start) / duration), e = 1 - Math.pow(1 - k, 3)
      const cur = a + (b - a) * e
      setV(cur); from.current = cur
      if (k < 1) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [value, duration])
  return <>{format(v)}</>
}

// Teks yang diketik huruf demi huruf, ala asisten AI.
export function Typewriter({ text, speed = 14, onDone }) {
  const [n, setN] = useState(reducedMotion() ? text.length : 0)
  useEffect(() => {
    if (reducedMotion()) { setN(text.length); onDone?.(); return }
    setN(0)
    let i = 0
    const id = setInterval(() => {
      i += 2
      setN(i)
      if (i >= text.length) { clearInterval(id); onDone?.() }
    }, speed)
    return () => clearInterval(id)
  }, [text])
  return <span className="tw">{text.slice(0, n)}{n < text.length && <i className="caret" />}</span>
}

// Input suara (Web Speech API), bahasa Indonesia. Tombol tidak muncul bila tak didukung.
export function useVoice(onText) {
  const Rec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  const [on, setOn] = useState(false)
  const rec = useRef(null)
  const start = () => {
    if (!Rec || on) return
    const r = new Rec()
    r.lang = 'id-ID'; r.interimResults = true; r.maxAlternatives = 1
    r.onresult = (e) => onText([...e.results].map((x) => x[0].transcript).join(' '), e.results[e.results.length - 1].isFinal)
    r.onend = () => setOn(false)
    r.onerror = () => setOn(false)
    rec.current = r; setOn(true); r.start()
  }
  const stop = () => rec.current?.stop()
  useEffect(() => () => rec.current?.abort?.(), [])
  return { supported: !!Rec, on, start, stop }
}

export function MicButton({ voice }) {
  if (!voice.supported) return null
  return (
    <button type="button" className={'mic' + (voice.on ? ' on' : '')} aria-label={voice.on ? 'Berhenti merekam' : 'Bicara'}
      onClick={() => (voice.on ? voice.stop() : voice.start())}>🎙️</button>
  )
}

// Input nominal dengan pemisah ribuan otomatis: ketik 300000 → tampil 300.000.
// value/onChange tetap berupa string angka murni ("300000").
export const fmtThousands = (digits) => (digits ? Number(digits).toLocaleString('id-ID') : '')
export function MoneyInput({ value, onChange, className = 'inp', ...rest }) {
  return (
    <div className="money">
      <span>Rp</span>
      <input {...rest} className={className} inputMode="numeric" value={fmtThousands(value)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 13))} />
    </div>
  )
}
