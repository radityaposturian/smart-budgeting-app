import { useEffect, useReducer } from 'react'
import { emptyState, demoData, uid } from './logic'

const KEY = 'duitin:v1'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...emptyState(), ...JSON.parse(raw) }
  } catch {}
  return emptyState()
}

export function reducer(s, a) {
  switch (a.type) {
    case 'add': return { ...s, transactions: [{ id: uid(), ...a.tx }, ...s.transactions] }
    case 'restore': return { ...s, transactions: [a.tx, ...s.transactions.filter((t) => t.id !== a.tx.id)] }
    case 'goal-restore': return { ...s, goals: [...s.goals.filter((g) => g.id !== a.goal.id), a.goal] }
    case 'remove': return { ...s, transactions: s.transactions.filter((t) => t.id !== a.id) }
    case 'budget': return { ...s, budgets: { ...s.budgets, [a.cat]: Math.max(0, a.value || 0) } }
    case 'goal-add': return { ...s, goals: [...s.goals, { id: uid(), saved: 0, ...a.goal }] }
    case 'goal-fund': return { ...s, goals: s.goals.map((g) => (g.id === a.id ? { ...g, saved: Math.max(0, g.saved + a.amount) } : g)) }
    case 'goal-remove': return { ...s, goals: s.goals.filter((g) => g.id !== a.id) }
    case 'demo': return demoData()
    case 'reset': return emptyState()
    case 'import': return { ...emptyState(), ...a.data }
    default: return s
  }
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {}
  }, [state])
  return [state, dispatch]
}
