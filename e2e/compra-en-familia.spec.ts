import { expect, test, type Page } from '@playwright/test'

// Compra en familia, sin voz: la familia crea el permiso, la persona elige y compra sin salir de la
// página, y las reglas de la familia frenan lo que no corresponde. WhatsApp nunca se abre de verdad.

test.beforeEach(async ({ context }) => {
  await context.route(/falabella\.com|paris\.cl|sodimac\.cl|wa\.me/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Fuera de la página</title>' }),
  )
})

async function fresh(page: Page, path = '/') {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.goto(path)
}

async function choose(page: Page, product: string) {
  await page.getByRole('button', { name: 'Prefiero escribir' }).click()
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

test('la familia crea el permiso y la persona compra sin salir de la página', async ({ page }) => {
  await fresh(page, '/?familia')
  await expect(page.getByRole('heading', { level: 1, name: 'Compras en familia' })).toBeVisible()
  await page.getByRole('button', { name: 'Crear el permiso de compras' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Compras de Rosa' })).toBeVisible()
  await expect(page.getByText('$0 de $60.000 este mes')).toBeVisible()

  await page.getByRole('button', { name: 'Abrir la página de Rosa' }).click()
  await expect(page.getByText('Puede comprar aquí mismo, con el permiso de Camila.')).toBeVisible()

  await choose(page, 'tostador')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeVisible()
  await expect(page.getByText('$23.980')).toBeVisible() // 19.990 + 3.990 de despacho.
  await fits(page, '¿Lo compro?')

  const pagesBefore = page.context().pages().length
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /Listo, quedó comprado/ })).toBeVisible()
  await expect(page.getByText(/Pedido DC-\d{4}/)).toBeVisible()
  await fits(page, 'compra lista')
  // Nadie salió a otra página ni se abrió otra pestaña.
  expect(page.context().pages().length).toBe(pagesBefore)

  await page.goto('/?familia')
  await expect(page.getByText('$23.980 de $60.000 este mes')).toBeVisible()
  await expect(page.getByText(/Tostador de pan de 2 rebanadas/)).toBeVisible()
})

test('sobre el máximo por compra no hay botón para comprar: hay uno para pedir permiso', async ({ page }) => {
  await fresh(page, '/?demo')
  await choose(page, 'estufa')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Esta compra necesita permiso' })).toBeVisible()
  await expect(page.getByText('Pasa del máximo por compra que puso Camila: $30.000.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sí, comprar' })).toHaveCount(0)
  const ask = page.getByRole('link', { name: /Pedirle permiso a Camila/ })
  await expect(ask).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/)
  await fits(page, 'necesita permiso')
})

test('con las compras en pausa, la persona no puede comprar', async ({ page }) => {
  await fresh(page, '/?familia')
  await page.getByRole('button', { name: 'Crear el permiso de compras' }).click()
  await page.getByRole('button', { name: 'Pausar las compras' }).click()
  await expect(page.getByText('Compras en pausa: Javiera no puede comprar.')).toBeVisible()
  await page.getByRole('button', { name: 'Abrir la página de Rosa' }).click()
  await choose(page, 'tostador')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByText('Camila dejó las compras en pausa por ahora.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sí, comprar' })).toHaveCount(0)
})

test('sin permiso de compras, «La quiero» sigue llevando a la guía para comprar en la tienda', async ({ page }) => {
  await fresh(page)
  await choose(page, 'tostador')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /Vamos a/ })).toBeVisible()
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
