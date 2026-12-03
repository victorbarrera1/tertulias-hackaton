import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Auditoría automática de accesibilidad con axe-core, en cada pantalla del recorrido principal.
// Revisa las reglas de WCAG 2.0, 2.1 y 2.2, niveles A y AA. No reemplaza una auditoría con personas
// ni con lectores de pantalla: encuentra lo que se puede comprobar de forma automática.

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function audit(page: Page, where: string) {
  await page.evaluate(() => document.fonts.ready)
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze()
  const summary = violations.map((violation) => `${violation.id}: ${violation.nodes.length} (${violation.help})`)
  expect(summary, `${where}: ${summary.join(' · ')}`).toEqual([])
}

test.beforeEach(async ({ context }) => {
  // El botón «Escuchar» aparece solo si el aparato tiene una voz en español. Aquí siempre hay una:
  // así las pantallas se miden en su caso más alto.
  await context.addInitScript(() => {
    Object.defineProperty(window.speechSynthesis, 'getVoices', {
      value: () => [{ lang: 'es-CL', name: 'Voz de prueba', default: true, localService: true, voiceURI: 'prueba' }],
    })
  })
  // Estas pruebas nunca piden un pago al servidor: se responde aquí que no firma (simulación local).
  await context.route('**/api/pagar', (route) =>
    route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'firma-deshabilitada' }) }),
  )
})

test('cada pantalla del recorrido pasa la auditoría de axe (WCAG 2.2 A y AA)', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.goto('/')
  await audit(page, 'portada')

  await page.getByRole('button', { name: 'Ver productos' }).click()
  await audit(page, 'menú de cuadros')
  await page.getByRole('button', { name: /Tostador/ }).click()
  await audit(page, 'opción')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await audit(page, '¿Lo compro?')
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Simulación lista' })).toBeVisible()
  await audit(page, 'simulación lista')

  await page.getByRole('button', { name: 'Volver al inicio' }).click()
  await page.getByRole('button', { name: 'Ver productos' }).click()
  await page.getByRole('button', { name: /Estufa/ }).click()
  await page.getByRole('button', { name: 'La quiero' }).click()
  await audit(page, 'necesita permiso')
  await page.getByRole('button', { name: 'Pedirle permiso a Camila' }).click()
  await audit(page, 'esperando a la familia')

  const family = await context.newPage()
  await family.goto('/?familia')
  await audit(family, 'pantalla de la familia')
  await family.getByRole('button', { name: 'Cambiar las reglas' }).click()
  await audit(family, 'reglas de la familia')

  await page.goto('/')
  await page.getByRole('button', { name: 'Conversar con Javiera' }).click()
  await audit(page, 'aviso antes de conversar')
  await page.goto('/')
  await page.getByRole('button', { name: 'Escribir', exact: true }).click()
  await audit(page, 'escribir')
  await page.goto('/')
  await page.getByRole('button', { name: 'Privacidad' }).click()
  await audit(page, 'privacidad')
})
