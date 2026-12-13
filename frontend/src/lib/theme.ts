import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

// One shared store, so every toggle on screen stays in sync.
// Follows the system setting until the user picks a theme; their pick is remembered.
const listeners = new Set<() => void>()
const media = window.matchMedia('(prefers-color-scheme: dark)')

function current(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  listeners.forEach((l) => l())
}

media.addEventListener('change', (e) => {
  if (!localStorage.getItem('theme')) apply(e.matches ? 'dark' : 'light')
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current)
  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', next)
    apply(next)
  }
  return { theme, toggle }
}
