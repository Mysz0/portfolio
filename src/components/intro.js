import { useSyncExternalStore } from 'react'

/* Tiny shared flag: has the loader handed over to the hero yet? */
let revealing = false
const subs = new Set()

export function startReveal() {
  if (revealing) return
  revealing = true
  subs.forEach((fn) => fn())
}

const subscribe = (fn) => {
  subs.add(fn)
  return () => subs.delete(fn)
}

export const isRevealing = () => revealing

export const useRevealing = () => useSyncExternalStore(subscribe, () => revealing)
