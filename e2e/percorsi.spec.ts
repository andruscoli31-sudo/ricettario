import { expect, test, type Page } from '@playwright/test'

const proposte = ['mercato', 'rivista', 'colori'] as const
const scegli = (page: Page, proposta: string) =>
  page.addInitScript((p) => { localStorage.getItem('ricettario.preferenze') ?? localStorage.setItem('ricettario.preferenze', JSON.stringify({ proposta: p, tema: 'sistema' })) }, proposta)
const senzaScorrimentoLaterale = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

for (const proposta of proposte) {
  test.describe(proposta, () => {
    test.beforeEach(({ page }) => scegli(page, proposta))

    test('dalla home alla ricetta, con le porzioni cambiate', async ({ page }) => {
      await page.goto('./')
      await senzaScorrimentoLaterale(page)
      await page.getByRole('searchbox').fill('ceci')
      await page.getByRole('searchbox').press('Enter')
      await expect(page.getByRole('status').filter({ hasText: 'ricett' })).toContainText('1 ricetta')
      await senzaScorrimentoLaterale(page)
      await page.getByRole('link', { name: /Hummus/ }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hummus di ceci')
      const ceci = page.locator('.riga').first()
      await expect(ceci).toContainText('250 g')
      for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Una porzione in più' }).click()
      await expect(ceci).toContainText('500 g')
      await expect(ceci).toContainText('Ricetta originale: 250 g')
      await expect(page.getByText('Tempi e temperature non cambiano da soli.')).toBeVisible()
      await senzaScorrimentoLaterale(page)
    })

    test('cucina, usa due timer e riprende da dove era', async ({ page }) => {
      await page.goto('./#/cucina/mapo-tofu?porzioni=2')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prepara tutto prima di accendere')
      await expect(page.locator('.testo-passaggio')).toContainText('250 g')
      await page.getByRole('button', { name: /Avvia timer/ }).click()
      await page.getByRole('button', { name: 'Avanti' }).click()
      await page.getByRole('button', { name: /Avvia timer/ }).click()
      await expect(page.locator('.barra-timer li')).toHaveCount(2)
      await senzaScorrimentoLaterale(page)
      await page.reload()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Scotta il tofu')
      await expect(page.locator('.barra-timer li')).toHaveCount(2)
      await page.goto('./#/')
      await page.getByRole('link', { name: /Stavi cucinando/ }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Scotta il tofu')
    })

    test('filtri combinati e nessun risultato', async ({ page }) => {
      await page.goto('./#/ricette?cucina=spagna&tempo=45')
      await expect(page.getByText('Nessuna ricetta corrisponde')).toBeVisible()
      await page.getByRole('button', { name: 'Togli i filtri' }).first().click()
      await expect(page.getByText('5 ricette')).toBeVisible()
    })
  })
}

test('funziona senza rete dopo la prima apertura', async ({ page, context }) => {
  await scegli(page, 'mercato')
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.goto('./#/ricetta/focaccia-in-teglia?porzioni=4')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Focaccia morbida in teglia')
  await expect(page.locator('.riga').first()).toContainText('250 g')
  await page.getByRole('link', { name: 'Inizia a cucinare' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mescola l’impasto')
})

test('ogni foto si carica e ha autore e licenza', async ({ page }) => {
  await scegli(page, 'rivista')
  for (const id of ['hummus', 'mapo-tofu', 'focaccia-in-teglia', 'tortilla-de-patatas', 'riso-mango-e-cocco']) {
    await page.goto(`./#/ricetta/${id}`)
    const foto = page.locator(`img[src$="${id}.webp"]`).first()
    await expect.poll(() => foto.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
    await expect(page.locator('.credito a')).toHaveCount(2)
  }
})

test('un link sbagliato spiega che cosa fare', async ({ page }) => {
  await page.goto('./#/ricetta/non-esiste')
  await expect(page.getByRole('heading', { name: 'Questa ricetta non c’è' })).toBeVisible()
})

test('il tema scelto resta dopo la chiusura', async ({ page }) => {
  await page.goto('./#/altro')
  await page.getByRole('button', { name: 'Scuro' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'scuro')
})
