import { expect, test, type Page } from '@playwright/test'

const senzaScorrimentoLaterale = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
const titolo = (page: Page) => page.getByRole('heading', { level: 1 })
const conServiceWorker = async (page: Page) => {
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
}

test('sceglie una ricetta, passa da 2 a 5 persone e la cucina senza rete', async ({ page, context }) => {
  await conServiceWorker(page)
  await senzaScorrimentoLaterale(page)
  await page.getByRole('searchbox').fill('tofu piccante')
  await page.getByRole('searchbox').press('Enter')
  await page.goto('./#/ricetta/mapo-tofu?porzioni=2')
  await expect(titolo(page)).toHaveText('Mapo tofu')
  await expect(page.locator('.riga').first()).toContainText('250 g')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Una porzione in più' }).click()
  await expect(page.locator('.riga').first()).toContainText('630 g')
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.riga').first()).toContainText('630 g')
  await page.getByRole('link', { name: 'Inizia a cucinare' }).click()
  await expect(page.locator('.testo-passaggio')).toContainText('630 g')
  while (await page.getByRole('button', { name: 'Avanti' }).isVisible()) await page.getByRole('button', { name: 'Avanti' }).click()
  await page.getByRole('button', { name: 'Ho finito' }).click()
  await expect(titolo(page)).toHaveText('Mapo tofu')
})

test('scarica tutto e apre senza rete una ricetta mai vista', async ({ page, context }) => {
  await conServiceWorker(page)
  await page.goto('./#/offline')
  await page.getByRole('button', { name: /^Scarica \d/ }).click()
  await expect(page.getByText('È già tutto su questo dispositivo.')).toBeVisible({ timeout: 20_000 })
  await context.setOffline(true)
  await page.goto('./#/ricetta/gulyas')
  await page.reload()
  await expect(titolo(page)).toHaveText('Gulasch ungherese')
  await page.goto('./#/ingrediente/ceci')
  await expect(titolo(page)).toHaveText('Ceci')
  await page.goto('./#/ricetta/hummus')
  await expect.poll(() => page.locator('.immagine-piatto img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
})

test('senza rete una ricetta mai aperta spiega che cosa fare', async ({ page, context }) => {
  await conServiceWorker(page)
  await context.setOffline(true)
  await page.goto('./#/ricetta/gulyas')
  await expect(page.getByText('Senza rete si aprono solo le ricette già viste')).toBeVisible()
})

test('parte dalla quantità di un ingrediente', async ({ page }) => {
  await page.goto('./#/ricetta/hummus')
  await page.getByText('Parti da quello che hai').click()
  await page.getByLabel('Ingrediente').selectOption({ label: 'ceci secchi' })
  await page.getByLabel(/Quanto ne hai/).fill('400')
  await page.getByRole('button', { name: /^Dosi per/ }).click()
  await expect(page.locator('.porzioni output')).toHaveText('circa 9,6 porzioni')
  await expect(page.locator('.riga').first()).toContainText('400 g')
  await page.getByRole('button', { name: 'Una porzione in più' }).click()
  await expect(page.locator('.porzioni output')).toHaveText('10 porzioni')
})

test('cerca con un refuso e combina i filtri', async ({ page }) => {
  await page.goto('./#/ricette')
  await page.getByRole('searchbox').fill('parmiggiana')
  await expect(page.locator('.manifesto').first()).toContainText('Parmigiana di melanzane')
  await page.goto('./#/ricette?cucina=spagna&portata=dolce')
  await expect(page.getByText('Nessuna ricetta corrisponde')).toBeVisible()
  await page.getByRole('button', { name: 'Mostra tutte le ricette' }).click()
  await page.getByLabel('Cucina').selectOption({ label: 'India' })
  await expect(titolo(page)).toHaveText('India')
  await page.getByText('Altri filtri').click()
  await page.getByLabel('Tempo totale').selectOption({ label: 'fino a 20 minuti' })
  const attese = await page.evaluate(async () => {
    const { ricette } = await (await fetch('dati/indice.json')).json() as { ricette: { cucine: string[]; tempi: { totale: number } }[] }
    return ricette.filter((r) => r.cucine.includes('india') && r.tempi.totale <= 20).length
  })
  expect(attese).toBeGreaterThan(0)
  await expect(page.locator('.manifesto')).toHaveCount(attese)
  await senzaScorrimentoLaterale(page)
})

test('i preferiti restano dopo la chiusura', async ({ page }) => {
  await page.goto('./#/ricetta/guacamole')
  const cuore = page.getByRole('button', { name: 'Guacamole: ricetta preferita' })
  await cuore.click()
  // Il cuore si accende quando il salvataggio è finito, non prima.
  await expect(cuore).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Guacamole: ricetta preferita' })).toHaveAttribute('aria-pressed', 'true')
  await page.goto('./#/ricette?preferiti=1')
  await expect(page.locator('.manifesto')).toHaveCount(1)
})

test('cucine del mondo e ingredienti', async ({ page }) => {
  await page.goto('./#/cucine')
  await senzaScorrimentoLaterale(page)
  await page.getByRole('link', { name: 'Marocco' }).click()
  await expect(page.locator('.manifesto').first()).toBeVisible()
  await page.goto('./#/ingredienti')
  await senzaScorrimentoLaterale(page)
  await page.getByRole('searchbox').fill('melansana')
  await page.getByRole('link', { name: 'Melanzana' }).click()
  await expect(page.getByRole('heading', { name: 'Ricette che lo usano' })).toBeVisible()
  await senzaScorrimentoLaterale(page)
})

test('cucina, usa due timer e riprende da dove era', async ({ page }) => {
  await page.goto('./#/cucina/mapo-tofu?porzioni=2')
  await expect(titolo(page)).toHaveText('Prepara tutto prima di accendere')
  await page.getByRole('button', { name: /Avvia timer/ }).click()
  await page.getByRole('button', { name: 'Avanti' }).click()
  await page.getByRole('button', { name: /Avvia timer/ }).click()
  await expect(page.locator('.barra-timer li')).toHaveCount(2)
  await senzaScorrimentoLaterale(page)
  await page.reload()
  await expect(titolo(page)).toHaveText('Scotta il tofu')
  await expect(page.locator('.barra-timer li')).toHaveCount(2)
  await page.goto('./#/')
  await page.getByRole('link', { name: /Stavi cucinando/ }).click()
  await expect(titolo(page)).toHaveText('Scotta il tofu')
})

test('una versione nuova dell’app non perde i dati della precedente', async ({ page }) => {
  // Archivio come lo lasciava la prima versione pubblicata: solo le cotture, versione 1 di Dexie (10 per IndexedDB).
  await page.route('**/*.js', (r) => r.abort())
  await page.goto('./')
  await page.evaluate(() => new Promise<void>((fatto, errore) => {
    const r = indexedDB.open('ricettario', 10)
    r.onupgradeneeded = () => r.result.createObjectStore('cotture', { keyPath: 'ricetta' }).createIndex('aggiornata', 'aggiornata')
    r.onsuccess = () => {
      const t = r.result.transaction('cotture', 'readwrite')
      t.objectStore('cotture').put({ ricetta: 'hummus', nome: 'Hummus di ceci', passo: 2, passi: 5, porzioni: 6, aggiornata: 1 })
      t.oncomplete = () => { r.result.close(); fatto() }
    }
    r.onerror = () => errore(r.error)
    localStorage.setItem('ricettario.preferenze', JSON.stringify({ proposta: 'rivista', tema: 'scuro' }))
  }))
  await page.unroute('**/*.js')
  await page.reload()
  await expect(page.getByRole('link', { name: /Stavi cucinando Hummus di ceci, passaggio 3/ })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'scuro')
})

test('ogni foto si carica e ha autore e licenza', async ({ page }) => {
  await page.goto('./')
  const { ricette } = await page.evaluate(async () => await (await fetch('dati/indice.json')).json()) as { ricette: { id: string; immagine: { file: string } | null }[] }
  const conFoto = ricette.filter((r) => r.immagine)
  expect(conFoto.length).toBeGreaterThan(4)
  const rotte = await page.evaluate(async (file) => (await Promise.all(file.map(async (f) => {
    const i = new Image()
    i.src = f
    return i.decode().then(() => null, () => f)
  }))).filter(Boolean), conFoto.flatMap((r) => [r.immagine!.file, r.immagine!.file.replace('.webp', '-p.webp')]))
  expect(rotte).toEqual([])
  await page.goto(`./#/ricetta/${conFoto[0]!.id}`)
  await expect(page.locator('.credito a')).toHaveCount(2)
  await page.goto('./#/crediti')
  await expect(page.locator('.credito')).toHaveCount(conFoto.length)
})

test('tornando indietro l’elenco è dove era', async ({ page }) => {
  await page.goto('./#/ricette')
  await page.locator('.manifesto').nth(14).click()
  await expect(page.locator('.scheda')).toBeVisible()
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await page.goBack()
  await expect(page.locator('.manifesto').nth(14)).toBeInViewport()
})

test('un link sbagliato spiega che cosa fare', async ({ page }) => {
  await page.goto('./#/ricetta/non-esiste')
  await expect(page.getByRole('heading', { name: 'Questa pagina non c’è' })).toBeVisible()
})
