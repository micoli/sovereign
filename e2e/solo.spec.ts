import { expect, type Page, test } from '@playwright/test'

const confirm = (page: Page) => page.locator('.panel [data-key="confirm"]')

// Without knowing where the territories are drawn, taps the board until one of them answers.
const tapUntilEnabled = async (page: Page, button: ReturnType<typeof confirm>, press = 0) => {
  const box = (await page.locator('.board canvas').boundingBox())!
  for (let row = 3; row < 9; row++) {
    for (let column = 1; column < 9; column++) {
      await page.mouse.move(box.x + (box.width * column) / 9, box.y + (box.height * row) / 10)
      await page.mouse.down()
      if (press) await page.waitForTimeout(press)
      await page.mouse.up()
      if (await button.isEnabled().catch(() => false)) return
    }
  }
  throw new Error('no territory answered')
}

const startSolo = async (page: Page) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Jouer en solo' }).click()
  await page.getByRole('button', { name: 'Commencer' }).click()
  await page.getByRole('button', { name: 'Fermer' }).click()
  await expect(page.locator('.board canvas')).toBeVisible()
}

const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)

test('a solo game goes from the home page to the end of a first turn', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await startSolo(page)
  expect(await fits(page)).toBe(true)

  const settle = page.getByRole('button', { name: 'Fonder ici' })
  await tapUntilEnabled(page, settle)
  await settle.click()

  await expect(page.locator('.panel[data-phase="reinforce"]')).toBeVisible({ timeout: 60_000 })
  await tapUntilEnabled(page, confirm(page), 600)
  await confirm(page).click()
  await page.locator('.panel [data-key="end"]').click()
  await expect(page.locator('.panel [data-key="end"]')).toBeHidden()
  expect(errors).toEqual([])
})

test('the installed game opens and resumes without a network', async ({ page, context }) => {
  await startSolo(page)
  await page.evaluate(async () => void (await navigator.serviceWorker.ready))
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.board canvas')).toBeVisible()
  await expect(page.getByText('Choisis ta capitale')).toBeVisible()
})

for (const [width, height] of [
  [320, 568],
  [667, 375],
  [768, 1024],
  [1280, 800],
]) {
  test(`every screen fits in ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Jouer en solo' })).toBeVisible()
    expect(await fits(page)).toBe(true)
    expect(await page.locator('.home h1').evaluate((title) => title.scrollWidth <= title.clientWidth)).toBe(true)
    await page.screenshot({ path: `test-results/home-${width}.png` })
    await page.getByRole('button', { name: 'Jouer en solo' }).click()
    await expect(page.getByRole('button', { name: 'Commencer' })).toBeInViewport()
    expect(await fits(page)).toBe(true)
    await page.getByRole('button', { name: 'Commencer' }).click()
    await page.getByRole('button', { name: 'Fermer' }).click()
    await expect(page.locator('.board canvas')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Fonder ici' })).toBeInViewport({ ratio: 1 })
    expect(await fits(page)).toBe(true)
    await page.waitForTimeout(500)
    await page.screenshot({ path: `test-results/game-${width}.png` })
  })
}
