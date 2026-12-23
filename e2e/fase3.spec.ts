import { expect, test, type Page } from '@playwright/test'

const senzaScorrimentoLaterale = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

test('valori per porzione, ricetta e 100 g, con la regola delle etichette', async ({ page }) => {
  await page.goto('./#/ricetta/guacamole')
  const n = page.locator('.nutrizione')
  await expect(n.locator('.energia dd')).toHaveText('253 kcal')
  await n.getByRole('button', { name: 'Ricetta intera' }).click()
  await expect(n.locator('.energia dd')).toHaveText('1012 kcal')
  await n.getByRole('button', { name: '100 g' }).click()
  await n.locator('summary', { hasText: /fibre/i }).click()
  await expect(n.getByText(/per 100 g\. Qui:/).first()).toBeVisible()
  await expect(n.getByRole('link', { name: /1924\/2006/ })).toBeVisible()
  // Un piatto cotto e mai pesato non ha i 100 g.
  await page.goto('./#/ricetta/ratatouille')
  await expect(page.locator('.nutrizione')).toBeVisible()
  await expect(page.locator('.nutrizione').getByRole('button', { name: '100 g' })).toHaveCount(0)
})

test('filtra per valori nutrizionali', async ({ page }) => {
  await page.goto('./#/ricette')
  const tutte = parseInt((await page.locator('.conteggio [role=status]').textContent())!)
  await page.getByText(/^Valori per porzione/).click()
  await page.getByLabel('Proteine').selectOption('min30')
  await page.getByLabel('Energia').selectOption('max600')
  await expect.poll(async () => parseInt((await page.locator('.conteggio [role=status]').textContent())!)).toBeLessThan(tutte / 2)
  await senzaScorrimentoLaterale(page)
  await expect(page.getByRole('link', { name: /Pollo al basilico thai/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Bibimbap/ })).toHaveCount(0)
})

test('confronta due ricette e due ingredienti', async ({ page }) => {
  await page.goto('./#/ricetta/hummus')
  await page.getByRole('link', { name: 'Confronta con un’altra ricetta' }).click()
  await page.getByLabel('Seconda ricetta').fill('mutabal')
  await page.getByRole('button', { name: 'Crema di melanzane e tahina' }).click()
  const energia = page.getByRole('row', { name: /^Energia \d/ })
  await expect(energia).toContainText('350 kcal')
  await expect(energia).toContainText('141 kcal')
  await senzaScorrimentoLaterale(page)
  await page.getByRole('button', { name: 'Ingredienti' }).click()
  await page.getByLabel('Primo ingrediente').fill('lenticchie secche')
  await page.getByRole('button', { name: 'lenticchie secche' }).first().click()
  await page.getByLabel('Secondo ingrediente').fill('lenticchie lessate')
  await page.getByRole('button', { name: 'lenticchie lessate' }).first().click()
  await expect(energia).toContainText('352 kcal')
  await expect(energia).toContainText('116 kcal')
  await page.reload()
  await expect(energia).toContainText('116 kcal')
})
