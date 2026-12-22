import { dayCell, expect, importMedicationVersions, loginAsGuest, openRoute, test } from './support/fixtures'

import type { Page } from '@playwright/test'

interface DialogCase {
  name: string
  route: string
  open: (page: Page) => Promise<void>
}

const clickButton = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' }).first().click()

const openMonthAction = async (page: Page, name: string) => {
  await page.getByTestId('calendar-actions-dropdown-trigger').click()
  await page.getByTestId('calendar-actions-dropdown-menu').getByText(name).click()
}

const DIALOGS: DialogCase[] = [
  {
    name: 'day events',
    route: 'calendario',
    open: (page) =>
      dayCell(page, '2026-06-10')
        .getByRole('button', { name: 'Ver ou adicionar eventos do dia' })
        .last()
        .click(),
  },
  { name: 'fullscreen calendar', route: 'calendario', open: (page) => openMonthAction(page, 'Tela Cheia') },
  { name: 'payments', route: 'calendario', open: (page) => openMonthAction(page, 'Valores a Pagar') },
  { name: 'rule diagnosis', route: 'calendario', open: (page) => page.getByTestId('audit-button-label').click() },
  {
    name: 'violations of a day',
    route: 'calendario',
    open: (page) =>
      page.locator('[data-testid^="day-cell-"]').getByRole('button', { name: /diagnóstico/ }).first().click(),
  },
  { name: 'month shifts', route: 'calendario', open: (page) => clickButton(page, 'Configurar') },
  { name: 'link people', route: 'calendario', open: (page) => clickButton(page, 'Vincular funcionários ao mês') },
  { name: 'link rules', route: 'calendario', open: (page) => clickButton(page, 'Vincular regras ao mês') },
  {
    name: 'availability',
    route: 'calendario',
    open: (page) => clickButton(page, 'Configurar disponibilidade de Dra. Camila Santos'),
  },
  { name: 'purchase', route: 'compras', open: (page) => page.getByTestId('purchases-new-button').click() },
  { name: 'person', route: 'pessoas', open: (page) => clickButton(page, 'Novo Funcionário') },
  { name: 'shift', route: 'turnos', open: (page) => clickButton(page, 'Novo Turno') },
  { name: 'delete shift', route: 'turnos', open: (page) => clickButton(page, 'Excluir') },
  { name: 'rule', route: 'regras', open: (page) => clickButton(page, 'Nova Regra') },
  { name: 'delete rule', route: 'regras', open: (page) => clickButton(page, 'Excluir') },
  { name: 'address', route: 'enderecos', open: (page) => clickButton(page, 'Novo Endereço') },
  {
    name: 'clear data',
    route: 'configuracoes',
    open: (page) => clickButton(page, 'Limpar Todos os Dados Locais'),
  },
]

const isFocusInDialog = (page: Page) =>
  page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"], [role="alertdialog"]')))

async function expectKeyboardToWork(page: Page) {
  const dialog = page.locator('[role="dialog"], [role="alertdialog"]')
  await expect(dialog).toHaveCount(1)
  await expect(dialog).toHaveAccessibleName(/\S/)
  expect(await isFocusInDialog(page), 'focus moves in').toBe(true)

  const controls = await dialog.locator('button, input, select, textarea, a[href]').count()
  for (let press = 0; press <= controls; press += 1) {
    await page.keyboard.press('Tab')
    if (!(await isFocusInDialog(page))) {
      expect(press, 'Tab presses before the focus left the dialog').toBeGreaterThan(controls)
    }
  }
  await page.keyboard.press('Shift+Tab')
  expect(await isFocusInDialog(page), 'Shift+Tab stays inside').toBe(true)

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
}

for (const { name, route, open } of DIALOGS) {
  test(`${name}: focus moves in, Tab stays inside, Escape closes`, async ({ page }) => {
    await loginAsGuest(page)
    await openRoute(page, route)
    await open(page)

    await expectKeyboardToWork(page)
  })
}

test('guest login: focus moves in, Tab stays inside, Escape closes', async ({ page }) => {
  await page.goto('./')
  await page.getByTestId('enter-as-guest-btn').click()

  await expectKeyboardToWork(page)
})

test('medication form: focus moves in, Tab stays inside, Escape closes', async ({ page }) => {
  await loginAsGuest(page)
  await importMedicationVersions(page)
  await page.getByTestId('medications-new-version-button').click()

  await expectKeyboardToWork(page)
})

test('Escape closes the calendar of a date field, and then the form', async ({ page }) => {
  await loginAsGuest(page)
  await openRoute(page, 'compras')
  await page.getByTestId('purchases-new-button').click()
  const form = page.getByTestId('purchase-form-modal')
  const calendar = page.locator('[data-slot="calendar"]')
  await form.getByRole('button', { name: 'Abrir calendário' }).click()
  await expect(calendar).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(calendar).toBeHidden()
  await expect(form).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(form).toBeHidden()
})
