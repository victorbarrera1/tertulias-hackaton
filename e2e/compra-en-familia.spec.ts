import { expect, test, type Page } from '@playwright/test'

// Compra en familia, sin voz: la persona elige y compra sin salir nunca de la página, las reglas de
// la familia frenan lo que no corresponde, y el permiso se pide y se aprueba dentro de la app.
// Si alguna prueba intentara salir a otra página, se respondería aquí y la prueba fallaría.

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
  await context.route(/falabella\.com|paris\.cl|sodimac\.cl|wa\.me/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Fuera de la página</title>' }),
  )
})

/** Abre la página sin nada guardado: el permiso de ejemplo (Rosa y Camila) se crea solo. */
async function fresh(page: Page, path = '/') {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.goto(path)
}

async function choose(page: Page, product: string) {
  await page.getByRole('button', { name: 'Escribir', exact: true }).click()
  await page.getByLabel('Producto que busca').fill(product)
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: '¿Le sirve esta?' })).toBeVisible()
}

/** La pantalla cabe entera: no se desliza hacia abajo ni hacia el lado. */
async function fits(page: Page, where: string) {
  // Se mide con la fuente de la página ya cargada, como la ve la persona.
  await page.evaluate(() => document.fonts.ready)
  const overflow = await page.evaluate(() => ({
    down: document.documentElement.scrollHeight - window.innerHeight,
    side: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }))
  expect.soft(overflow.down, `${where} no debe deslizarse hacia abajo`).toBeLessThanOrEqual(1)
  expect.soft(overflow.side, `${where} no debe deslizarse hacia el lado`).toBeLessThanOrEqual(1)
}

test('sin configurar nada, la persona compra sin salir de la página y la familia lo ve', async ({ page, context }) => {
  await fresh(page)
  await expect(page.locator('.cover__note')).toHaveText('Es una demostración: las compras son de prueba.')

  await choose(page, 'tostador')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeVisible()
  await expect(page.getByText('$23.980')).toBeVisible() // 19.990 + 3.990 de despacho.
  await fits(page, '¿Lo compro?')

  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Simulación lista' })).toBeVisible()
  await expect(page.getByText(/Referencia DC-\d{4}/)).toBeVisible()
  await fits(page, 'compra lista')
  // Nadie salió a otra página ni se abrió otra pestaña, y no hay enlaces hacia afuera.
  expect(context.pages()).toHaveLength(1)
  await expect(page.locator('main a[href^="http"]')).toHaveCount(0)

  await page.goto('/?familia')
  await expect(page.getByRole('heading', { level: 1, name: 'Compras de Rosa' })).toBeVisible()
  await expect(page.getByText('$23.980 de $60.000 este mes')).toBeVisible()
  await expect(page.getByText(/Tostador de pan de 2 rebanadas/)).toBeVisible()
})

test('sobre el máximo, la persona pide permiso en la app, la familia aprueba y se compra', async ({ page, context }) => {
  await fresh(page)
  await choose(page, 'estufa')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Esta compra necesita permiso' })).toBeVisible()
  await expect(page.getByText('Pasa del máximo por compra que puso Camila: $30.000.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sí, comprar' })).toHaveCount(0)
  await fits(page, 'necesita permiso')

  await page.getByRole('button', { name: 'Pedirle permiso a Camila' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Esperando a Camila' })).toBeVisible()
  expect(context.pages()).toHaveLength(1) // No se abrió WhatsApp ni otra página.

  // La familia, en su pestaña, ve el pedido y lo aprueba.
  const familyTab = await context.newPage()
  await familyTab.goto('/?familia')
  await expect(familyTab.getByText(/Rosa quiere comprar Estufa eléctrica/)).toBeVisible()
  await familyTab.getByRole('button', { name: 'Aprobar', exact: true }).click()
  await familyTab.close()

  // La pantalla de la persona cambia sola: ahora puede comprar.
  await expect(page.getByText('Camila aprobó esta compra.')).toBeVisible()
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Simulación lista' })).toBeVisible()
})

test('si la familia no aprueba, no hay botón para comprar', async ({ page, context }) => {
  await fresh(page)
  await choose(page, 'estufa')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await page.getByRole('button', { name: 'Pedirle permiso a Camila' }).click()
  const familyTab = await context.newPage()
  await familyTab.goto('/?familia')
  await familyTab.getByRole('button', { name: 'No aprobar' }).click()
  await familyTab.close()
  await expect(page.getByText('Camila no aprobó esta compra.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sí, comprar' })).toHaveCount(0)
})

test('con las compras en pausa, la persona no puede comprar', async ({ page }) => {
  await fresh(page, '/?familia')
  await page.getByRole('button', { name: 'Pausar las compras' }).click()
  await expect(page.getByText('Compras en pausa: Javiera no puede comprar.')).toBeVisible()
  await page.getByRole('button', { name: 'Abrir la página de Rosa' }).click()
  await choose(page, 'tostador')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByText('Camila dejó las compras en pausa por ahora.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sí, comprar' })).toHaveCount(0)
})

test('la familia cambia las reglas desde su pantalla', async ({ page }) => {
  await fresh(page, '/?familia')
  await page.getByRole('button', { name: 'Cambiar las reglas' }).click()
  await page.getByLabel('Máximo por compra').fill('40000')
  await page.getByRole('button', { name: 'Guardar las reglas' }).click()
  await expect(page.getByText(/Máximo por compra: \$40\.000/)).toBeVisible()
  await page.getByRole('button', { name: 'Abrir la página de Rosa' }).click()
  await choose(page, 'estufa')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeVisible()
})

test('el menú de cuadros lleva de un toque a dónde conviene, y cabe sin deslizar', async ({ page }) => {
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size)
    await fresh(page)
    await fits(page, `portada ${size.width}`)
    await page.getByRole('button', { name: 'Ver productos' }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Qué necesita?' })).toBeFocused()
    // Un cuadro por producto, con texto visible, más el de Javiera.
    await expect(page.locator('.tile')).toHaveCount(6)
    await expect(page.getByRole('button', { name: 'Hervidor eléctrico de 1,7 litros' })).toContainText('Hervidor eléctrico')
    await fits(page, `productos ${size.width}`)
    await page.getByRole('button', { name: /Hervidor/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Le sirve esta?' })).toBeVisible()
  }
})
