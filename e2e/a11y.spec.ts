import AxeBuilder from '@axe-core/playwright'

import { expect, loginAsGuest, openRoute, test } from './support/fixtures'

import type { Page } from '@playwright/test'

const WCAG_A_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

// Known and left out on purpose: fixing it changes the labels of many buttons, so it needs its own
// decision. Remove the rule from this list once the app passes it.
const KNOWN_ISSUES = ['label-content-name-mismatch']

async function violationsOf(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_A_AA)
    .disableRules(KNOWN_ISSUES)
    .analyze()
  return violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    targets: violation.nodes.map((node) => node.target.join(' ')).slice(0, 5),
  }))
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('login page', async ({ page }) => {
      await page.goto('./')
      await expect(page.getByTestId('enter-as-guest-btn')).toBeVisible()

      expect(await violationsOf(page)).toEqual([])
    })

    for (const route of [
      'calendario',
      'compras',
      'medicamentos',
      'pessoas',
      'turnos',
      'regras',
      'enderecos',
      'configuracoes',
    ]) {
      test(route, async ({ page }) => {
        await loginAsGuest(page)
        await openRoute(page, route)
        await page.waitForLoadState('networkidle')

        await expect(page.locator('html')).toHaveClass(theme === 'dark' ? /dark/ : /^(?!.*dark)/)
        expect(await violationsOf(page)).toEqual([])
      })
    }
  })
}
