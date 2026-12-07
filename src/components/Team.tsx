import { PLAYERS } from '../config/players'
import type { Owner, Team } from '../domain/types'

const sizes = {
  sm: 'h-3.5 w-5 text-[7px]',
  md: 'h-4.5 w-6 text-[8px]',
  lg: 'h-7 w-10 text-[11px]',
  xl: 'h-12 w-16 text-base',
}

/** Bandeira da seleção, ou "escudo" colorido com a sigla para times personalizados. */
export function Flag({ team, size = 'md' }: { team?: Pick<Team, 'flag' | 'code' | 'color'> | null; size?: keyof typeof sizes }) {
  const cls = `${sizes[size]} inline-block shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 dark:ring-white/10`
  if (!team) return <span className={`${cls} bg-neutral-300 dark:bg-night-700`} />
  if (team.flag) {
    return <img src={`${import.meta.env.BASE_URL}flags/${team.flag}.svg`} alt="" className={`${cls} object-cover`} loading="lazy" />
  }
  const bg = team.color ?? '#555'
  return (
    <span className={`${cls} grid place-items-center font-black leading-none`} style={{ background: bg, color: textOn(bg) }}>
      {team.code.slice(0, 3)}
    </span>
  )
}

function textOn(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#111' : '#fff'
}

export function OwnerDot({ owner, className = '' }: { owner?: Owner; className?: string }) {
  if (!owner) return null
  return (
    <span
      title={PLAYERS[owner].name}
      className={`inline-block size-2 shrink-0 rounded-full ${owner === 'p1' ? 'bg-brand-500' : 'bg-neutral-900 ring-1 ring-white dark:bg-white dark:ring-0'} ${className}`}
    />
  )
}

export function OwnerChip({ owner, short = false }: { owner?: Owner; short?: boolean }) {
  if (!owner) return null
  const name = PLAYERS[owner].name
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
        owner === 'p1' ? 'bg-brand-500 text-white' : 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
      }`}
    >
      {short ? name.slice(0, 1) : name}
    </span>
  )
}

/** Bandeira + nome (+ bolinha do dono). */
export function TeamName({
  team,
  size = 'md',
  showOwner = true,
  short = false,
  reverse = false,
  className = '',
}: {
  team?: (Team & { owner?: Owner }) | null
  size?: keyof typeof sizes
  showOwner?: boolean
  short?: boolean
  /** Nome antes da bandeira (lado do mandante, alinhado à direita). */
  reverse?: boolean
  className?: string
}) {
  return (
    <span className={`flex min-w-0 items-center gap-2 ${reverse ? 'flex-row-reverse text-right' : ''} ${className}`}>
      <Flag team={team} size={size} />
      <span className="truncate">{team ? (short ? team.code : team.name) : 'A definir'}</span>
      {showOwner && <OwnerDot owner={team?.owner} />}
    </span>
  )
}
