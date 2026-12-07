import type { ReactNode } from 'react'
import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { useAuth } from '../data/auth'
import { useLoaded } from '../data/store'
import { InstallPrompt } from './InstallPrompt'
import { SoccerBall } from './SoccerBall'
import { ThemeToggle } from './ThemeToggle'

const links: { to: string; label: string; icon: ReactNode; end: boolean }[] = [
  { to: '/', label: 'Início', icon: '🏠', end: true },
  { to: '/artilharia', label: 'Artilharia', icon: <SoccerBall className="size-[1.1em]" />, end: false },
  { to: '/historico', label: 'Histórico', icon: '🏆', end: false },
  { to: '/gerenciar', label: 'Gerenciar', icon: '⚙️', end: false },
]

function navClass({ isActive }: { isActive: boolean }) {
  return [
    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-brand-500/10 text-brand-600 dark:bg-brand-500/20 dark:text-brand-400'
      : 'text-neutral-600 hover:bg-neutral-200 dark:text-neutral-300 dark:hover:bg-night-800',
  ].join(' ')
}

export function Layout() {
  const { mode, user } = useAuth()
  const loaded = useLoaded()
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-white/85 backdrop-blur dark:bg-night-950/85">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="grid size-8 place-items-center rounded-lg bg-brand-500 shadow-sm ring-2 ring-white dark:ring-night-950">
              <SoccerBall className="size-6" />
            </span>
            Resenha <span className="text-brand-500">FC</span>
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
            {mode === 'firebase' && (
              <NavLink
                to="/login"
                title={user ? `Conectado: ${user.email}` : undefined}
                className="flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-200 dark:border-night-700 dark:hover:bg-night-800"
              >
                {user ? (
                  <>
                    <span className="grid size-5 place-items-center rounded-full bg-brand-500 text-[11px] font-bold text-white uppercase">{user.email[0]}</span>
                    <span className="hidden sm:inline">Conta</span>
                  </>
                ) : (
                  'Entrar'
                )}
              </NavLink>
            )}
          </div>
        </div>
        <div className="tricolor-stripe h-1.5 w-full" aria-hidden />
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 sm:pb-6">
        {loaded ? (
          <Outlet />
        ) : (
          <div className="grid place-items-center py-24 text-neutral-500" role="status">
            <SoccerBall className="size-10 animate-bounce-slow" />
            <p className="mt-3 text-sm">Carregando a resenha…</p>
          </div>
        )}
      </main>

      {/* Navegação inferior no celular */}
      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-neutral-200 bg-white/95 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden dark:border-night-800 dark:bg-night-950/95">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className={(s) => navClass(s) + ' !px-2'}>
            <span className="flex flex-col items-center text-[11px]">
              <span className="text-lg">{l.icon}</span>
              {l.label}
            </span>
          </NavLink>
        ))}
      </nav>
      <InstallPrompt />
      <ScrollRestoration />
    </div>
  )
}
