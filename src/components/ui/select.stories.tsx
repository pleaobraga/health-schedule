import { useState } from 'react'
import { userEvent, within } from 'storybook/test'

import { Select } from './select'

import type { Meta, StoryObj } from '@storybook/react-vite'

interface SelectDemoProps {
  initial?: string
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
}

function SelectDemo({ initial = '', placeholder, disabled, invalid }: SelectDemoProps) {
  const [value, setValue] = useState(initial)

  return (
    <div className="w-64">
      <Select
        value={value}
        onValueChange={setValue}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={invalid}
        aria-label="Categoria"
        data-testid="demo-select"
      >
        <option value="">Sem categoria</option>
        <option value="MEDICATION">Medicamentos</option>
        <option value="SUPPLIES">Insumos e Suprimentos</option>
        <option value="TRANSPORT" disabled>
          Transporte
        </option>
      </Select>
    </div>
  )
}

const meta: Meta<typeof SelectDemo> = {
  title: 'UI/Select',
  component: SelectDemo,
}

export default meta
type Story = StoryObj<typeof SelectDemo>

export const Empty: Story = {}

export const WithValue: Story = { args: { initial: 'MEDICATION' } }

export const Disabled: Story = { args: { initial: 'SUPPLIES', disabled: true } }

export const Invalid: Story = { args: { invalid: true } }

export const Open: Story = {
  args: { initial: 'MEDICATION' },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByTestId('demo-select-trigger'))
  },
}
