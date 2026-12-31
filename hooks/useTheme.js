'use client'

import { useEffect, useSyncExternalStore } from 'react'

const KEY = 'digr-theme'
const listeners = new Set()

function subscribe(callback) {
  listeners.add(callback)
  window.addEventListener('storage', callback)
  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', callback)
  }
}

function getSnapshot() {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

const getServerSnapshot = () => 'dark'

export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  // keep the <html> class in sync with the theme
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
  }, [theme])

  function toggleTheme() {
    try {
      localStorage.setItem(KEY, theme === 'dark' ? 'light' : 'dark')
    } catch {
      // storage blocked, theme just won't persist
    }
    listeners.forEach(l => l())
  }

  return [theme, toggleTheme]
}