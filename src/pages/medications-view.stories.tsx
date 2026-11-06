import { MemoryRouter } from 'react-router-dom'
import { userEvent, within } from 'storybook/test'

import { MedicationsView } from './medications-view'
import { useScheduleStore } from '../store/use-schedule-store'

import type { MedicationScheduleVersion } from '../types'
import type { Meta, StoryObj } from '@storybook/react-vite'

const VERSIONS: MedicationScheduleVersion[] = [
    {
      id: 'medver_1',
      effectiveDate: '2026-03-01',
      professional: 'Dra. Marina',
      explanation: 'Início do acompanhamento medicamentoso',
      medications: [
        {
          id: 'med_lamo',
          name: 'Lamotrigina',
          dosage: '100 mg',
          source: 'Farmácia Popular',
          responsible: 'Dra. Marina',
          specialty: 'Psiquiatra',
        },
        {
          id: 'med_vitd',
          name: 'Vitamina D',
          dosage: '50.000 UI',
          source: 'Drogaria Central',
        },
      ],
      times: ['08:00', '20:00'],
      doses: {
        med_lamo: {
          '08:00': '1 comprimido',
          '20:00': '1 comprimido',
        },
        med_vitd: {
          '08:00': '2 gotas',
        },
      },
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-01T10:00:00.000Z',
    },
    {
      id: 'medver_2',
      effectiveDate: '2026-03-13',
      professional: 'Dr. Carlos',
      explanation: 'Ajuste de dose matinal e inclusão de Melatonina à noite',
      medications: [
        {
          id: 'med_lamo',
          name: 'Lamotrigina',
          dosage: '100 mg',
          source: 'Farmácia Popular',
          responsible: 'Dra. Marina',
          specialty: 'Psiquiatra',
        },
        {
          id: 'med_vitd',
          name: 'Vitamina D',
          dosage: '50.000 UI',
          source: 'Drogaria Central',
        },
        {
          id: 'med_mela',
          name: 'Melatonina',
          dosage: '3 mg',
          source: 'Manipulação',
          responsible: 'Dr. Carlos',
        },
      ],
      times: ['08:00', '20:00', '22:00'],
      doses: {
        med_lamo: {
          '08:00': '1.5 comprimidos',
          '20:00': '1 comprimido',
        },
        med_vitd: {
          '08:00': '2 gotas',
        },
        med_mela: {
          '22:00': '1 cápsula',
        },
      },
      createdAt: '2026-03-13T10:00:00.000Z',
      updatedAt: '2026-03-13T10:00:00.000Z',
    },
  ]

const renderWithVersions = () => {
  useScheduleStore.setState({ medicationVersions: VERSIONS })
  return <MedicationsView />
}

const meta: Meta<typeof MedicationsView> = {
  title: 'Pages/MedicationsView',
  component: MedicationsView,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="min-h-screen flex bg-slate-100 dark:bg-slate-950">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof MedicationsView>

export const Empty: Story = {
  render: () => {
    useScheduleStore.setState({ medicationVersions: [] })
    return <MedicationsView />
  },
}

export const WithVersions: Story = {
  render: renderWithVersions,
}

export const SpecialtyFilterActive: Story = {
  render: renderWithVersions,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByTestId('medications-specialty-filter-trigger'),
    )
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByTestId(
        'medications-specialty-filter-option-psiquiatra',
      ),
    )
  },
}

export const TimeHighlighted: Story = {
  render: renderWithVersions,
  play: async ({ canvasElement }) => {
    const table = within(canvasElement).getByTestId('medications-schedule-table')
    await userEvent.click(within(table).getByRole('button', { name: '08:00' }))
  },
}
