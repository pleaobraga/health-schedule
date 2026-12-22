import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { useModalDialog } from './use-modal-dialog'
import { Select } from '../components/ui/select'

interface TestDialogProps {
  name: string
  isLocked?: boolean
  onClose?: () => void
  children?: React.ReactNode
}

/** A button that opens a dialog with two buttons, plus whatever is passed as children */
function TestDialog({ name, isLocked, onClose, children }: TestDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const handleClose = () => {
    setIsOpen(false)
    onClose?.()
  }
  const dialogRef = useModalDialog(isOpen, handleClose, { isLocked })

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open {name}</button>
      {isOpen && (
        <div ref={dialogRef} role="dialog" aria-label={name}>
          <button>First {name}</button>
          {children}
          <button>Last {name}</button>
        </div>
      )}
    </>
  )
}

const button = (name: string) => screen.getByRole('button', { name })

describe('useModalDialog', () => {
  it('moves the focus in when it opens and back when Escape closes it', async () => {
    const user = userEvent.setup()
    render(<TestDialog name="A" />)

    await user.click(button('Open A'))
    expect(screen.getByRole('dialog', { name: 'A' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button('Open A')).toHaveFocus()
  })

  it('focuses the control marked with data-autofocus', async () => {
    const user = userEvent.setup()
    render(
      <TestDialog name="A">
        <input aria-label="Name" data-autofocus />
      </TestDialog>,
    )

    await user.click(button('Open A'))
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(button('Open A')).toHaveFocus()
  })

  it('keeps Tab inside, in both directions', async () => {
    const user = userEvent.setup()
    render(
      <>
        <TestDialog name="A" />
        <button>Outside</button>
      </>,
    )
    await user.click(button('Open A'))

    await user.tab()
    expect(button('First A')).toHaveFocus()
    await user.tab()
    expect(button('Last A')).toHaveFocus()
    await user.tab()
    expect(button('First A')).toHaveFocus()
    await user.tab({ shift: true })
    expect(button('Last A')).toHaveFocus()
  })

  it('goes to the last control on Shift+Tab right after opening', async () => {
    const user = userEvent.setup()
    render(<TestDialog name="A" />)
    await user.click(button('Open A'))

    await user.tab({ shift: true })
    expect(button('Last A')).toHaveFocus()
  })

  it('closes one dialog per Escape, from the top', async () => {
    const user = userEvent.setup()
    render(
      <TestDialog name="A">
        <TestDialog name="B" />
      </TestDialog>,
    )
    await user.click(button('Open A'))
    await user.click(button('Open B'))

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'B' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'A' })).toBeInTheDocument()
    expect(button('Open B')).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('ignores Escape while locked', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<TestDialog name="A" isLocked onClose={onClose} />)
    await user.click(button('Open A'))

    await user.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('leaves the dialog open when Escape closes a Select inside it', async () => {
    const user = userEvent.setup()
    render(
      <TestDialog name="A">
        <Select data-testid="field" value="1">
          <option value="1">One</option>
        </Select>
      </TestDialog>,
    )
    await user.click(button('Open A'))
    await user.click(screen.getByTestId('field-trigger'))
    expect(screen.getByTestId('field-content')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('field-content')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'A' })).toBeInTheDocument()
  })
})
