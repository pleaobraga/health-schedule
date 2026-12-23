import { backgroundRgbOf, dayCell, expect, loginAsGuest, openRoute, test } from './support/fixtures'

import type { Locator, Page } from '@playwright/test'

const MIN_CALENDAR_WIDTHS = { phone: [360, 390, 430], desktop: [768, 1024, 1280, 1510] }

/** Badges, names and buttons drawn past the edge of their own day */
const contentOutsideDayCells = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="day-cell-"], [data-testid^="fullscreen-day-number-"]')]
      .map((element) => element.closest('[data-testid^="day-cell-"]') ?? element.parentElement?.parentElement)
      .flatMap((cell) => {
        if (!cell) return []
        const { left, right } = cell.getBoundingClientRect()
        return [...cell.querySelectorAll('*')]
          .filter((element) => {
            const box = element.getBoundingClientRect()
            return box.width > 0 && (box.left < left - 1 || box.right > right + 1)
          })
          .filter((element) => {
            // A long name is cut by its own `truncate` box, so it isn't drawn outside
            const clip = element.parentElement?.closest('.truncate')
            return !clip || clip.getBoundingClientRect().right > right + 1
          })
          .map((element) => `${cell.getAttribute('data-testid') ?? 'cell'}: ${element.textContent?.trim()}`)
      })
      .slice(0, 5),
  )

const useTheme = async (page: Page, theme: 'dark' | 'light') => {
  await page.evaluate((value) => localStorage.setItem('theme', value), theme)
  await page.reload()
}

/** 0 is black and 255 is white */
const brightnessOf = async (locator: Locator) => {
  const [red = 0, green = 0, blue = 0] = await backgroundRgbOf(locator)
  return (red + green + blue) / 3
}

const contrastBetween = async (one: Locator, other: Locator) => {
  const luminances = await Promise.all(
    [one, other].map(async (locator) => {
      const [red = 0, green = 0, blue = 0] = (await backgroundRgbOf(locator)).map((channel) => {
        const ratio = channel / 255
        return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }),
  )
  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05)
}

test.describe('calendar cells', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsGuest(page)
    await openRoute(page, 'calendario')
  })

  test('nothing is drawn outside its day', async ({ page, isMobile }) => {
    for (const width of isMobile ? MIN_CALENDAR_WIDTHS.phone : MIN_CALENDAR_WIDTHS.desktop) {
      await page.setViewportSize({ width, height: 844 })

      expect(await contentOutsideDayCells(page), `at ${width}px`).toEqual([])
    }
  })

  test('nothing is drawn outside its day while editing', async ({ page, isMobile }) => {
    await page.getByRole('button', { name: 'Edição' }).click()

    for (const width of isMobile ? MIN_CALENDAR_WIDTHS.phone : MIN_CALENDAR_WIDTHS.desktop) {
      await page.setViewportSize({ width, height: 844 })

      expect(await contentOutsideDayCells(page), `at ${width}px`).toEqual([])
    }
  })

  test('the availability highlight fits next to warnings and events', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the highlight button only exists on desktop')
    await page.getByTitle('Destacar disponibilidade no calendário').first().click()

    for (const width of [1024, 1280, 1510]) {
      await page.setViewportSize({ width, height: 844 })

      expect(await contentOutsideDayCells(page), `at ${width}px`).toEqual([])
    }
  })

  test('the full screen calendar keeps everything inside its day', async ({ page }) => {
    await page.getByTestId('calendar-actions-dropdown-trigger').click()
    await page.getByTestId('calendar-actions-dropdown-menu').getByText('Tela Cheia').click()
    await expect(page.locator('#fullscreen-calendar-modal-container')).toBeVisible()

    expect(await contentOutsideDayCells(page)).toEqual([])
  })
})

test('days of another month stand out from the current month in the light theme', async ({ page }) => {
  await loginAsGuest(page)
  await useTheme(page, 'light')
  await openRoute(page, 'calendario')

  expect(
    await contrastBetween(dayCell(page, '2026-05-31'), dayCell(page, '2026-06-01')),
  ).toBeGreaterThan(1.4)

  await page.getByTestId('calendar-actions-dropdown-trigger').click()
  await page.getByTestId('calendar-actions-dropdown-menu').getByText('Tela Cheia').click()
  const fullscreenCell = (date: string) =>
    page.getByTestId(`fullscreen-day-number-${date}`).locator('xpath=ancestor::div[contains(@class, "border-b")][1]')

  expect(
    await contrastBetween(fullscreenCell('2026-05-31'), fullscreenCell('2026-06-01')),
  ).toBeGreaterThan(1.4)
})

test('the item name shows in the purchase history', async ({ page }) => {
  await loginAsGuest(page)
  await openRoute(page, 'compras')
  await page.getByRole('button', { name: 'Ver histórico de Arroz 5kg' }).first().click()
  const title = page.getByTestId('item-history').getByRole('heading', { name: 'Arroz 5kg' })

  expect((await title.boundingBox())?.width).toBeGreaterThan(60)
})

test('the link people buttons keep a margin from the edge', async ({ page }) => {
  await loginAsGuest(page)
  await openRoute(page, 'calendario')
  await page.getByRole('button', { name: 'Vincular funcionários ao mês' }).click()
  const button = await page.getByRole('button', { name: /^Adicionar Selecionad/ }).boundingBox()

  expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) - 12)
})

test('the menu marks the calendar as current at both of its addresses', async ({ page, isMobile }) => {
  await loginAsGuest(page)
  const menu = page.getByTestId(isMobile ? 'mobile-bottom-nav' : 'hover-sidebar')

  for (const route of ['', 'calendario']) {
    await openRoute(page, route)
    await expect(menu.locator('[aria-current="page"]')).toHaveCount(1)
  }
})

test.describe('dark mode', () => {
  test('the page is dark before the app loads', async ({ page }) => {
    await page.route('**/*.{js,css}', (route) => route.abort())
    await page.addInitScript(() => localStorage.setItem('theme', 'dark'))
    await page.goto('./')

    expect(await brightnessOf(page.locator('html'))).toBeLessThan(40)
  })

  test('the login theme stays after a guest enters', async ({ page }) => {
    await page.goto('./')
    await useTheme(page, 'light')
    await loginAsGuest(page)

    await expect(page.locator('html')).not.toHaveClass(/dark/)
  })

  test('form fields stay dark while focused', async ({ page }) => {
    await loginAsGuest(page)
    await useTheme(page, 'dark')

    for (const [route, button] of [
      ['pessoas', 'Novo Funcionário'],
      ['turnos', 'Novo Turno'],
      ['regras', 'Nova Regra'],
      ['enderecos', 'Novo Endereço'],
      ['compras', 'Nova Compra'],
    ] as const) {
      await openRoute(page, route)
      await page.getByRole('button', { name: button }).first().click()
      const fields = page.getByRole('dialog').locator('input[type="text"], input[type="time"], textarea')
      await expect(fields.first()).toBeVisible()

      for (const field of await fields.all()) {
        await field.focus()
        await expect
          .poll(() => brightnessOf(field), { message: `${button} fields` })
          .toBeLessThan(90)
      }
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    }
  })
})
