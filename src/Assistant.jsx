import React, { useEffect, useRef, useState } from 'react'
import { answer, factsFor, SUGGESTIONS } from './advisor'
import { llmAvailable, askLLM } from './ai'
import { Typewriter, useVoice, MicButton } from './ui'
import { haptic } from './fx'

export default function Assistant({ state, a, onClose, onGoal }) {
  const [msgs, setMsgs] = useState([{ who: 'ai', text: 'Hai! Tanya apa aja soal uangmu. Aku jawab dari data yang ada di HP-mu 💜', done: true }])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [llm, setLlm] = useState(false)
  const [useLlm, setUseLlm] = useState(false)
  const end = useRef(null)
  const voice = useVoice((t, final) => { setQ(t); if (final) setTimeout(() => send(t), 250) })

  useEffect(() => { llmAvailable().then(setLlm) }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs, busy])

  async function send(text = q) {
    const question = text.trim()
    if (!question || busy) return
    haptic()
    setQ('')
    setMsgs((m) => [...m, { who: 'me', text: question }])
    setBusy(true)
    const base = answer(question, state, a)
    let reply = base.text, via = 'Dihitung dari datamu'
    // jeda singkat supaya terasa "berpikir"
    await new Promise((r) => setTimeout(r, 450 + Math.random() * 350))
    if (useLlm && llm && base.intent !== 'nodata') {
      try { reply = await askLLM(question, factsFor(state, a), base.text); via = 'Dirapikan AI di perangkat' } catch {}
    }
    setBusy(false)
    setMsgs((m) => [...m, { who: 'ai', text: reply, via, goal: base.intent === 'afford' && /target tabungan/.test(base.text) }])
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet chat" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="row chat-head">
          <h2><span className="spark">✦</span> Tanya Duitin</h2>
          <button className="x" aria-label="Tutup" onClick={onClose}>×</button>
        </div>
        <div className="msgs">
          {msgs.map((m, i) => (
            <div key={i} className={'msg ' + m.who}>
              {m.who === 'ai' && i === msgs.length - 1 && !m.done
                ? <Typewriter text={m.text} onDone={() => setMsgs((x) => x.map((y, k) => (k === i ? { ...y, done: true } : y)))} />
                : m.text}
              {m.via && <small className="via">{m.via}</small>}
              {m.goal && <button className="pill" onClick={onGoal}>🎯 Buat target</button>}
            </div>
          ))}
          {busy && <div className="msg ai typing"><i /><i /><i /></div>}
          <div ref={end} />
        </div>
        <div className="chips">
          {SUGGESTIONS.map((s) => <button key={s} className="pill" onClick={() => send(s)}>{s}</button>)}
        </div>
        <form className="ask" onSubmit={(e) => { e.preventDefault(); send() }}>
          <input className="inp" value={q} onChange={(e) => setQ(e.target.value)} placeholder={voice.on ? 'Mendengarkan…' : 'Tanya, mis. "bisa beli sepatu 500rb?"'} />
          <MicButton voice={voice} />
          <button className="btn send" disabled={!q.trim() || busy} aria-label="Kirim">➤</button>
        </form>
        {llm && (
          <label className="llm">
            <input type="checkbox" checked={useLlm} onChange={(e) => setUseLlm(e.target.checked)} />
            Pakai AI bawaan browser untuk merapikan jawaban (eksperimental)
          </label>
        )}
      </div>
    </div>
  )
}
