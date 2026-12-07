import { useCallback, useState, type ReactNode } from 'react'
import { Button, Modal } from './ui'

export interface ConfirmOptions {
  title: ReactNode
  message?: ReactNode
  confirmLabel?: string
  /** Ação destrutiva (exclusão): botão vermelho. Padrão: true. */
  danger?: boolean
  onConfirm: () => void
}

/**
 * Modal de confirmação padrão do app (no lugar do confirm() do navegador).
 * Uso: const [confirmDialog, ask] = useConfirm(); ask({ title, message, onConfirm }); e renderize {confirmDialog}.
 */
export function useConfirm() {
  const [req, setReq] = useState<ConfirmOptions | null>(null)
  const ask = useCallback((o: ConfirmOptions) => setReq(o), [])
  const close = useCallback(() => setReq(null), [])

  const dialog = (
    <Modal open={!!req} onClose={close} title={req?.title}>
      {req?.message && <div className="text-sm text-neutral-600 dark:text-neutral-300">{req.message}</div>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={close} autoFocus>
          Cancelar
        </Button>
        <Button
          variant={req?.danger === false ? 'primary' : 'danger'}
          onClick={() => {
            const fn = req?.onConfirm
            setReq(null)
            fn?.()
          }}
        >
          {req?.confirmLabel ?? 'Excluir'}
        </Button>
      </div>
    </Modal>
  )
  return [dialog, ask] as const
}
