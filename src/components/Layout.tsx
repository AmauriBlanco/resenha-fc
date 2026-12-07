import { NavLink, Outlet } from 'react-router'
import { ThemeToggle } from './ThemeToggle'

const links = [
  { to: '/', label: 'Início', icon: '🏠', end: true },
  { to: '/historico', label: 'Histórico', icon: '🏆', end: false },
  { to: '/gerenciar', label: 'Gerenciar', icon: '⚙️', end: false },
]

function navClass({ isActive }: { isActive: boolean }) {
  return [
    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-pitch-500/15 text-pitch-600 dark:text-pitch-400'
      : 'text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-night-800',
  ].join(' ')
}

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-night-800 dark:bg-night-950/80">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="grid size-8 place-items-center rounded-lg bg-pitch-500 text-night-950">⚽</span>
            Resenha <span className="text-pitch-500">FC</span>
          </NavLink>
          <nav className="ml-auto hidden gap-1 sm:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <ThemeToggle />
            <NavLink
              to="/login"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-200 dark:border-night-700 dark:hover:bg-night-800"
            >
              Entrar
            </NavLink>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 sm:pb-6">
        <Outlet />
      </main>

      {/* Navegação inferior no celular */}
      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-slate-200 bg-white/95 py-1 backdrop-blur sm:hidden dark:border-night-800 dark:bg-night-950/95">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
            <span className="flex flex-col items-center text-xs">
              <span className="text-lg">{l.icon}</span>
              {l.label}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
