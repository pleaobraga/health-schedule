import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format } from 'date-fns'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DatePicker } from './date-picker'
import { i18n } from '../../i18n'

const day = (iso: string) =>
  document.querySelector<HTMLButtonElement>(`button[data-day="${iso}"]`)

describe('DatePicker', () => {
  it('opens on the month of the value and reports the picked day as YYYY-MM-DD', () => {
    const onChange = vi.fn()
    render(<DatePicker value="2026-03-13" onChange={onChange} data-testid="d" />)

    expect(screen.getByTestId('d-text')).toHaveValue('13/03/2026')
    fireEvent.click(screen.getByTestId('d-trigger'))
    expect(screen.getByTestId('d-popover')).toHaveTextContent(/março 2026/i)

    fireEvent.click(day('2026-03-20') as HTMLButtonElement)

    expect(onChange).toHaveBeenCalledWith('2026-03-20')
    expect(screen.queryByTestId('d-popover')).not.toBeInTheDocument()
  })

  it('keeps the value when the selected day is clicked again', () => {
    const onChange = vi.fn()
    render(<DatePicker value="2026-03-13" onChange={onChange} data-testid="d" />)

    fireEvent.click(screen.getByTestId('d-trigger'))
    fireEvent.click(day('2026-03-13') as HTMLButtonElement)

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByTestId('d-popover')).not.toBeInTheDocument()
  })

  it('writes the weekdays with their accents', () => {
    render(<DatePicker value="2026-03-13" onChange={vi.fn()} data-testid="d" />)

    fireEvent.click(screen.getByTestId('d-trigger'))

    expect(screen.getByTestId('d-popover')).toHaveTextContent('domsegterquaquisexsáb')
  })

  it('navigates months with translated controls', () => {
    render(<DatePicker value="2026-03-13" onChange={vi.fn()} data-testid="d" />)

    fireEvent.click(screen.getByTestId('d-trigger'))
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
    expect(screen.getByTestId('d-popover')).toHaveTextContent(/fevereiro 2026/i)

    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))
    expect(screen.getByTestId('d-popover')).toHaveTextContent(/março 2026/i)
  })

  it('picks today through the shortcut', () => {
    const onChange = vi.fn()
    render(<DatePicker value="2020-01-01" onChange={onChange} data-testid="d" />)

    fireEvent.click(screen.getByTestId('d-trigger'))
    fireEvent.click(screen.getByTestId('d-today'))

    expect(onChange).toHaveBeenCalledWith(format(new Date(), 'yyyy-MM-dd'))
  })

  it('closes only the calendar on Escape, keeping the modal around it open', async () => {
    const onModalEscape = vi.fn()
    window.addEventListener('keydown', onModalEscape)
    render(<DatePicker value="2026-03-13" onChange={vi.fn()} data-testid="d" />)

    await userEvent.click(screen.getByTestId('d-trigger'))
    await userEvent.keyboard('{Escape}')
    window.removeEventListener('keydown', onModalEscape)

    expect(screen.queryByTestId('d-popover')).not.toBeInTheDocument()
    expect(onModalEscape).not.toHaveBeenCalled()
  })

  describe('typing a date', () => {
    afterEach(async () => {
      await i18n.changeLanguage('pt-BR')
    })

    it('adds the slashes and reports the date once it is complete', async () => {
      const onChange = vi.fn()
      render(<DatePicker value="" onChange={onChange} data-testid="d" />)
      const field = screen.getByTestId('d-text')

      await userEvent.type(field, '1506202')
      expect(field).toHaveValue('15/06/202')
      expect(onChange).not.toHaveBeenCalled()

      await userEvent.type(field, '6')
      expect(field).toHaveValue('15/06/2026')
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith('2026-06-15')
    })

    it('reads month first in English', async () => {
      await i18n.changeLanguage('en-US')
      const onChange = vi.fn()
      render(<DatePicker value="" onChange={onChange} data-testid="d" />)
      const field = screen.getByTestId('d-text')

      expect(field).toHaveAttribute('placeholder', 'mm/dd/yyyy')
      await userEvent.type(field, '06152026')

      expect(onChange).toHaveBeenCalledWith('2026-06-15')
    })

    it('ignores anything that is not a digit', async () => {
      render(<DatePicker value="" onChange={vi.fn()} data-testid="d" />)
      const field = screen.getByTestId('d-text')

      await userEvent.type(field, '1a5-0x6')

      expect(field).toHaveValue('15/06')
    })

    it('accepts a pasted date with its slashes', async () => {
      const onChange = vi.fn()
      render(<DatePicker value="" onChange={onChange} data-testid="d" />)

      await userEvent.click(screen.getByTestId('d-text'))
      await userEvent.paste('15/06/2026')

      expect(onChange).toHaveBeenCalledWith('2026-06-15')
    })

    it('flags an impossible date and goes back to the last valid one on blur', async () => {
      const onChange = vi.fn()
      render(<DatePicker value="2026-03-13" onChange={onChange} data-testid="d" />)
      const field = screen.getByTestId('d-text')

      await userEvent.clear(field)
      onChange.mockClear()
      await userEvent.type(field, '31022026')

      expect(field).toHaveAttribute('aria-invalid', 'true')
      expect(onChange).not.toHaveBeenCalled()

      await userEvent.tab()

      expect(field).toHaveValue('13/03/2026')
      expect(field).not.toHaveAttribute('aria-invalid', 'true')
    })

    it('goes back to the last valid date when left incomplete', async () => {
      const onChange = vi.fn()
      render(<DatePicker value="2026-03-13" onChange={onChange} data-testid="d" />)
      const field = screen.getByTestId('d-text')

      await userEvent.type(field, '{Backspace}{Backspace}')
      expect(field).toHaveValue('13/03/20')

      await userEvent.tab()

      expect(field).toHaveValue('13/03/2026')
      expect(onChange).not.toHaveBeenCalled()
    })

    it('clears the date when the field is emptied', async () => {
      const onChange = vi.fn()
      render(<DatePicker value="2026-03-13" onChange={onChange} data-testid="d" />)

      await userEvent.clear(screen.getByTestId('d-text'))

      expect(onChange).toHaveBeenCalledWith('')
    })

    it('keeps the caret in place when fixing a digit in the middle', async () => {
      const onChange = vi.fn()
      render(<DatePicker value="2026-03-13" onChange={onChange} data-testid="d" />)
      const field = screen.getByTestId<HTMLInputElement>('d-text')

      await userEvent.type(field, '{Backspace}', {
        initialSelectionStart: 5,
        initialSelectionEnd: 5,
      })
      expect(field.selectionStart).toBe(4)

      await userEvent.keyboard('4')

      expect(field).toHaveValue('13/04/2026')
      expect(onChange).toHaveBeenCalledWith('2026-04-13')
    })

    it('replaces what was typed when a day is picked', async () => {
      render(<DatePicker value="2026-03-13" onChange={vi.fn()} data-testid="d" />)
      const field = screen.getByTestId('d-text')

      await userEvent.type(field, '{Backspace}')
      await userEvent.click(screen.getByTestId('d-trigger'))
      await userEvent.click(day('2026-03-20') as HTMLButtonElement)

      expect(field).toHaveValue('13/03/2026')
    })

    it('opens the calendar on the typed month', async () => {
      function Controlled() {
        const [value, setValue] = useState('')
        return <DatePicker value={value} onChange={setValue} data-testid="d" />
      }
      render(<Controlled />)

      await userEvent.type(screen.getByTestId('d-text'), '10082026')
      await userEvent.click(screen.getByTestId('d-trigger'))

      expect(screen.getByTestId('d-popover')).toHaveTextContent(/agosto 2026/i)
    })

    it('does not accept typing when disabled', () => {
      render(<DatePicker value="" onChange={vi.fn()} data-testid="d" disabled />)

      expect(screen.getByTestId('d-text')).toBeDisabled()
      expect(screen.getByTestId('d-trigger')).toBeDisabled()
    })
  })
})
