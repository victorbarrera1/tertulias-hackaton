import { chromium, expect, test, type Page } from '@playwright/test'

// La página en celulares, tablets y computadores, y con zoom o letra ampliada.
// En ningún tamaño se desliza hacia el lado. Con zoom o letra grande sí se puede deslizar hacia
// abajo, y ningún control queda fuera de alcance.

const SIZES = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]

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

async function noSideScroll(page: Page, where: string) {
  await page.evaluate(() => document.fonts.ready)
  const side = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect.soft(side, `${where} no debe deslizarse hacia el lado`).toBeLessThanOrEqual(1)
}

/** Cada control de la pantalla se puede traer a la vista y queda entero dentro de ella. */
async function allReachable(page: Page, where: string) {
  const buttons = page.locator('main button:visible, main a:visible, main input:visible')
  const count = await buttons.count()
  expect(count, `${where}: debe haber controles`).toBeGreaterThan(0)
  for (let index = 0; index < count; index += 1) {
    const control = buttons.nth(index)
    await control.scrollIntoViewIfNeeded()
    await expect.soft(control, `${where}: control ${index + 1} de ${count}`).toBeInViewport({ ratio: 0.99 })
  }
}

/** El recorrido completo. En cada pantalla corre la revisión que se le pasa. */
async function walk(page: Page, check: (where: string) => Promise<void>) {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Conversar con Javiera' })).toBeVisible()
  await check('portada')
  await page.getByRole('button', { name: 'Conversar con Javiera' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Antes de conversar' })).toBeVisible()
  await check('aviso antes de conversar')
  await page.getByRole('button', { name: 'Volver al inicio' }).click()
  await page.getByRole('button', { name: 'Ver productos' }).click()
  await check('productos')
  await page.getByRole('button', { name: /Tostador/ }).click()
  await check('opción')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeVisible()
  await check('¿Lo compro?')
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Simulación lista' })).toBeVisible()
  await check('simulación lista')
  await page.getByRole('button', { name: 'Volver al inicio' }).click()
  await page.getByRole('button', { name: 'Escribir', exact: true }).click()
  await check('escribir')
  await page.getByRole('button', { name: 'Volver al inicio' }).click()
  await page.getByRole('button', { name: 'Privacidad' }).click()
  await check('privacidad')
  await page.goto('/?familia')
  await expect(page.getByRole('heading', { level: 1, name: 'Compras de Rosa' })).toBeVisible()
  await check('familia')
}

test('en celular, tablet y computador nada se desliza hacia el lado y el botón principal se ve', async ({ page }) => {
  for (const size of SIZES) {
    await page.setViewportSize(size)
    const label = `${size.width} × ${size.height}`
    await walk(page, (where) => noSideScroll(page, `${where} (${label})`))
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Conversar con Javiera' }), label).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Escribir', exact: true }), label).toBeInViewport({ ratio: 1 })
  }
})

test('con zoom al 400 % (320 × 256) se desliza solo hacia abajo y todo se alcanza', async ({ page }) => {
  // Un computador de 1280 × 1024 con zoom al 400 % deja una vista de 320 × 256.
  await page.setViewportSize({ width: 320, height: 256 })
  await walk(page, async (where) => {
    await noSideScroll(page, `${where} (zoom 400 %)`)
    await allReachable(page, `${where} (zoom 400 %)`)
  })
})

test('con la letra del navegador al doble, en un celular, nada se corta y todo se alcanza', async ({ baseURL }) => {
  // Un navegador aparte, con su letra por defecto en 32 px en vez de 16: como una persona que la agrandó.
  const browser = await chromium.launch({ args: ['--blink-settings=defaultFontSize=32'] })
  try {
    const context = await browser.newContext({ baseURL, viewport: { width: 360, height: 640 }, locale: 'es-CL' })
    await context.route('**/api/pagar', (route) =>
      route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'firma-deshabilitada' }) }),
    )
    const page = await context.newPage()
    await page.goto('/')
    // La letra base de la página es 125 % de la del navegador: 40 px.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('40px')
    await walk(page, async (where) => {
      await noSideScroll(page, `${where} (letra al doble)`)
      await allReachable(page, `${where} (letra al doble)`)
    })
  } finally {
    await browser.close()
  }
})
