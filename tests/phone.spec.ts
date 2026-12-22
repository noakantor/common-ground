import { expect, test } from '@playwright/test'
import { planCamping, setDay } from './helpers'

const startJuly = async (page: import('@playwright/test').Page) => { await page.goto('/'); await setDay(page, 'July 6'); await expect(page.getByText('12 credits').first()).toBeVisible(); await page.goto('/borrowings') }

test('extend the sleeping bag on a computer', async ({ page }) => {
  await startJuly(page)
  await page.getByRole('link', { name: /Extend loan/ }).click()
  await page.getByRole('button', { name: 'Extend to July 13' }).dblclick()
  await expect(page.getByText('Return by July 13 at Central Library')).toBeVisible()
  await expect(page.getByText('11 credits')).toBeVisible()
})

test('someone else’s booking limits the extension', async ({ page }) => {
  await page.goto('/')
  await setDay(page, 'July 6')
  await page.getByRole('button', { name: /account and demo/i }).click()
  await page.getByRole('switch', { name: /Sleeping bag booked/ }).check()
  await page.goto('/extend/10531')
  await expect(page.getByText('Someone booked it from July 12')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Extend to July 11' })).toBeEnabled()
})

test('reset returns to the start, and broken saved data recovers', async ({ page }) => {
  await startJuly(page)
  await page.getByRole('button', { name: /account and demo/i }).click()
  await page.getByRole('button', { name: 'Reset demo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reset demo' }).click()
  await expect(page.getByText('20 credits')).toBeVisible()
  await page.evaluate(() => localStorage.setItem('common-ground', '{broken'))
  await page.reload()
  await expect(page.getByText(/started again from June 10/)).toBeVisible()
})

test.describe('at 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test('extend the sleeping bag on a phone', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('button', { name: /^July 6/ }).click()
    await page.goto('/borrowings')
    await page.getByRole('link', { name: /Extend loan/ }).click()
    await page.getByRole('button', { name: 'Extend to July 13' }).click()
    await expect(page.getByRole('heading', { name: 'You have until July 13' })).toBeVisible()
    await page.reload()
    await page.getByRole('link', { name: 'Back to My Borrowings' }).click()
    await expect(page.getByText('Return by July 13 at Central Library')).toBeVisible()
  })
  test('nothing is wider than the screen', async ({ page }) => {
    await planCamping(page)
    for (const path of ['/', '/dates', '/catalog', '/item/tent', '/item/cooler', '/reservation', '/borrowings', '/contribute/1', '/staff/reservations']) {
      await page.goto(path)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390)
    }
  })
})
