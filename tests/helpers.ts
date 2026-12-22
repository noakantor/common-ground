import { expect, type Page } from '@playwright/test'

export const setDay = async (page: Page, label: string) => {
  await page.getByRole('button', { name: /account and demo settings/i }).first().click()
  await page.getByRole('button', { name: new RegExp(`^${label}`) }).click()
  await page.keyboard.press('Escape')
}
export const planCamping = async (page: Page) => {
  await page.goto('/')
  await page.getByText('Camping & Travel').click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: /Pick-up date/ }).click()
  await page.getByRole('button', { name: 'June 12, 2026' }).click()
  await page.getByRole('button', { name: 'June 15, 2026' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await page.getByText('Central Library').click()
  await page.getByRole('button', { name: 'See results' }).click()
  await expect(page.getByText('6 items match your plans.')).toBeVisible()
}
export const addItem = async (page: Page, name: string) => {
  await page.goto('/catalog')
  await page.getByRole('link', { name: new RegExp(name) }).click()
  await page.getByRole('button', { name: 'Add to Reservation' }).click()
}
export const PHOTO = 'public/photos/cat-garden.jpg'
