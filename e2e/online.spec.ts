import { expect, test } from '@playwright/test'

// Crosses the public brokers and a real WebRTC link: run it with ONLINE=1, not in the CI.
test.skip(!process.env.ONLINE, 'needs the network')

test('two devices play one game, which survives the loss of its host', async ({ browser }) => {
  const [first, second] = await Promise.all([browser.newContext(), browser.newContext()])
  const [host, guest] = await Promise.all([first.newPage(), second.newPage()])
  await host.goto('/')
  await host.getByLabel('Ton nom').fill('Alba')
  await host.getByRole('button', { name: 'Créer une partie' }).click()
  const code = (await host.locator('.lobby h1').textContent())!

  await guest.goto(`/?join=${code}`)
  await guest.getByLabel('Ton nom').fill('Bruno')
  await guest.getByRole('button', { name: 'Rejoindre' }).click()
  await expect(guest.getByText('Alba')).toBeVisible({ timeout: 40_000 })
  await guest.getByRole('button', { name: 'Prêt', exact: true }).click()
  await host.getByRole('button', { name: 'Commencer' }).click()
  await host.getByRole('button', { name: 'Fermer' }).click()
  await guest.getByRole('button', { name: 'Fermer' }).click()

  await host.getByRole('button', { name: 'Discussion' }).click()
  await host.getByRole('button', { name: 'Bravo !' }).click()
  await expect(guest.locator('.bubble')).toHaveText('Bravo !')

  await first.close()
  await expect(guest.getByText('L’hôte ne répond plus')).toBeVisible({ timeout: 20_000 })
  await expect(guest.getByText('L’hôte ne répond plus')).toBeHidden({ timeout: 20_000 })
  await guest.getByRole('button', { name: 'Menu' }).click()
  await expect(guest.getByRole('button', { name: 'Revenir au salon' })).toBeVisible()
})
