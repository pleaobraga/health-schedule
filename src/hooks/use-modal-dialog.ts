import { useEffect, useEffectEvent, useRef } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]',
].join(',')

/** Menus opened from a dialog but rendered on body, with their own keyboard handling */
const PORTALLED_MENU_SELECTOR = '[data-radix-popper-content-wrapper], [role="listbox"]'

/** Open dialogs, the last one on top: only that one answers the keyboard */
const openDialogs: HTMLElement[] = []

function getFocusableElements(dialog: HTMLElement) {
  return [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (element) => element.tabIndex >= 0 && (element.checkVisibility?.() ?? true),
  )
}

function keepTabInside(event: KeyboardEvent, dialog: HTMLElement) {
  const focused = document.activeElement
  const isInside = dialog.contains(focused)
  if (!isInside && focused?.closest(PORTALLED_MENU_SELECTOR)) return

  const elements = getFocusableElements(dialog)
  const first = elements[0] ?? dialog
  const last = elements[elements.length - 1] ?? dialog
  const isAtEdge = event.shiftKey
    ? focused === first || focused === dialog
    : focused === last

  if (!isInside || isAtEdge) {
    event.preventDefault()
    const target = event.shiftKey ? last : first
    target.focus()
  }
}

export interface ModalDialogOptions {
  /** Ignores Escape, for actions that can't be interrupted */
  isLocked?: boolean
}

/**
 * Keyboard behavior shared by every modal: the focus moves in when it opens and goes back when it
 * closes, Tab stays inside, and Escape closes only the top one. Attach the returned ref to the
 * `role="dialog"` element, and call the hook before any early return. Mark a control with
 * `data-autofocus` (not `autoFocus`, which hides from the hook what had the focus before) to focus
 * it instead of the dialog.
 */
export function useModalDialog(
  isOpen: boolean,
  onClose: () => void,
  { isLocked = false }: ModalDialogOptions = {},
) {
  const dialogRef = useRef<HTMLDivElement>(null)

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const dialog = dialogRef.current
    if (!dialog || openDialogs[openDialogs.length - 1] !== dialog) return

    if (event.key === 'Tab') {
      keepTabInside(event, dialog)
    } else if (event.key === 'Escape') {
      // Closing can promote the dialog below before its own listener runs for this same key press
      event.stopImmediatePropagation()
      if (!isLocked) onClose()
    }
  })

  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return

    const focusedBefore = document.activeElement
    openDialogs.push(dialog)

    dialog.tabIndex = -1
    const initialFocus = dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog
    initialFocus.focus({ preventScroll: true })

    const handleWindowKeyDown = (event: KeyboardEvent) => handleKeyDown(event)
    window.addEventListener('keydown', handleWindowKeyDown)

    return () => {
      window.removeEventListener('keydown', handleWindowKeyDown)
      openDialogs.splice(openDialogs.indexOf(dialog), 1)
      if (focusedBefore instanceof HTMLElement && focusedBefore.isConnected) {
        focusedBefore.focus({ preventScroll: true })
      }
    }
  }, [isOpen])

  return dialogRef
}
