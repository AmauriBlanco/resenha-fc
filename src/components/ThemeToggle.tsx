import { useState } from 'react'

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggle() {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('resenha-theme', next ? 'dark' : 'light')
    setDark(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={dark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
      className="grid size-9 place-items-center rounded-lg text-lg hover:bg-neutral-200 dark:hover:bg-night-800"
    >
      {dark ? '☀️' : '🌙'}
    </button>
  )
}
