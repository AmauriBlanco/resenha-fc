import { useEffect, useState } from 'react'
import { SoccerBall } from './SoccerBall'
import { Button } from './ui'

/** Evento do Chrome/Edge que permite abrir o "Instalar app" quando a pessoa quiser. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const KEY = 'resenha-install-dismissed'
const SNOOZE_DAYS = 7

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

function snoozed() {
  const at = Number(localStorage.getItem(KEY) ?? 0)
  return Date.now() - at < SNOOZE_DAYS * 24 * 60 * 60 * 1000
}

/**
 * Aviso no rodapé sugerindo instalar o app.
 * - Chrome/Edge (PC e Android): botão "Instalar" abre a instalação nativa.
 * - iPhone/iPad (Safari): mostra o passo a passo (Compartilhar → Adicionar à Tela de Início).
 * Não aparece se o app já estiver instalado; "Agora não" esconde por 7 dias.
 */
export function InstallPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [ios] = useState(() => isIOS())
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isStandalone() || snoozed()) return
    let timer: number | undefined
    const show = () => {
      timer = window.setTimeout(() => setVisible(true), 2500)
    }
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as BeforeInstallPromptEvent)
      show()
    }
    const onInstalled = () => {
      setVisible(false)
      setEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    if (ios) show()
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [ios])

  if (!visible || (!event && !ios)) return null

  const dismiss = () => {
    localStorage.setItem(KEY, String(Date.now()))
    setVisible(false)
  }

  async function install() {
    if (!event) return
    await event.prompt()
    const { outcome } = await event.userChoice
    setEvent(null)
    setVisible(false)
    if (outcome === 'dismissed') localStorage.setItem(KEY, String(Date.now()))
  }

  return (
    <div
      role="dialog"
      aria-label="Instalar o app"
      className="animate-fade-up fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md sm:bottom-5"
    >
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl shadow-black/30 dark:border-night-700 dark:bg-night-900">
        <div className="tricolor-stripe h-1" aria-hidden />
        <div className="flex items-start gap-3 p-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-500 ring-2 ring-white dark:ring-night-950">
            <SoccerBall className="size-8" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">Instale o Resenha FC</p>
            {ios && !event ? (
              <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
                Toque em <ShareIcon /> <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.
              </p>
            ) : (
              <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">Abre em janela própria, mais rápido e funciona offline.</p>
            )}
            <div className="mt-3 flex gap-2">
              {event && (
                <Button className="!py-1.5" onClick={install}>
                  Instalar
                </Button>
              )}
              <Button variant="ghost" className="!py-1.5" onClick={dismiss}>
                {event ? 'Agora não' : 'Entendi'}
              </Button>
            </div>
          </div>
          <button onClick={dismiss} className="-mt-1 -mr-1 rounded-lg px-2 text-xl text-neutral-400 hover:bg-neutral-100 dark:hover:bg-night-800" aria-label="Fechar">
            ×
          </button>
        </div>
      </div>
    </div>
  )
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="inline size-4 -translate-y-px align-middle" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
