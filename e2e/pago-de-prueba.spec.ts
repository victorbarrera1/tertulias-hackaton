import AxeBuilder from '@axe-core/playwright'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'

// Qué dice la página después del «sí», en cada caso. El servidor de pagos se reemplaza aquí por
// uno falso: estas pruebas nunca firman ni pagan nada. La pantalla de la persona y el panel de la
// familia deben decir lo mismo, y nunca «comprado», «pagado» ni una fecha de entrega.

const EXPLORER = 'https://explorer.solana.com/tx/firma-de-prueba?cluster=devnet'

interface FakeServer {
  /** Cuántas veces se le pidió pagar. */
  pays: number
  /** Cuántas veces se consultó el estado. */
  checks: number
  /** Qué hace al pagar. */
  mode: 'confirma' | 'rechaza' | 'paga-y-pierde-la-respuesta'
  /** El servidor sí pagó, aunque la respuesta se haya perdido. */
  paid: boolean
  /** La consulta de estado ya puede ver el pago en la cadena. */
  visible: boolean
}

async function fakeServer(context: BrowserContext, mode: FakeServer['mode']): Promise<FakeServer> {
  const server: FakeServer = { pays: 0, checks: 0, mode, paid: false, visible: true }
  await context.route('**/api/pagar', async (route) => {
    const body = route.request().postDataJSON() as { accion: string; productId?: string }
    const json = (status: number, data: unknown) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
    if (body.accion === 'cotizar') {
      // El total lo pone el servidor. Aquí, los del tostador y de la estufa de la revisión guardada.
      const total = body.productId === 'tostador' ? 23_980 : 33_980
      return json(200, { operacion: 'cotizacion.firmada', quoteId: 'op-1', total, vence: Date.now() + 300_000 })
    }
    if (body.accion === 'pagar') {
      server.pays += 1
      if (server.mode === 'rechaza') return json(409, { estado: 'rechazado', error: 'OverPeriodBudget' })
      server.paid = true
      if (server.mode === 'paga-y-pierde-la-respuesta') return route.abort('connectionreset')
      return json(200, { estado: 'confirmado', signature: 'firma-de-prueba', explorer: EXPLORER, repetida: false })
    }
    server.checks += 1
    return json(200, server.paid && server.visible ? { estado: 'confirmado', signature: 'firma-de-prueba', explorer: EXPLORER, repetida: true } : { estado: 'sin-confirmar' })
  })
  return server
}

async function toPurchase(page: Page, product = 'tostador') {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.goto('/')
  await page.getByRole('button', { name: 'Escribir', exact: true }).click()
  await page.getByLabel('Producto que busca').fill(product)
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeVisible()
}

async function audit(page: Page, where: string) {
  await page.evaluate(() => document.fonts.ready)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((violation) => violation.id), where).toEqual([])
}

const NEVER = /comprado|pagado:|llega|días hábiles/i

test('pago confirmado: dice que el pago de prueba quedó registrado y que no hay pedido a la tienda', async ({ page, context }) => {
  const server = await fakeServer(context, 'confirma')
  await toPurchase(page)
  // Antes del «sí» se ve producto, tienda, total y que es una prueba. Los $3.990 no son de la tienda.
  await expect(page.locator('.buy-what')).toContainText('Tostador')
  await expect(page.getByText('Despacho de prueba')).toBeVisible()
  await expect(page.locator('.test-note')).toContainText('Compra de prueba: no se cobra dinero real')

  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'El pago de prueba quedó registrado' })).toBeFocused()
  await expect(page.getByText('Esta demostración no envía un pedido a la tienda.')).toBeVisible()
  await expect(page.getByText(/Referencia DC-\d{4}/)).toBeVisible()
  await expect(page.locator('main')).not.toContainText(NEVER)
  // La persona no sale de la página: el comprobante lo ve la familia.
  await expect(page.locator('main a[href^="http"]')).toHaveCount(0)
  expect(server.pays).toBe(1)
  await audit(page, 'pago de prueba registrado')

  await page.goto('/?familia')
  await expect(page.locator('.pay-state')).toHaveText('Pago de prueba registrado')
  await expect(page.getByRole('link', { name: /Ver el comprobante/ })).toHaveAttribute('href', EXPLORER)
  await expect(page.locator('main')).not.toContainText(NEVER)
})

test('pago incierto: no se repite; un segundo sí y una recarga recuperan la misma operación', async ({ page, context }) => {
  const server = await fakeServer(context, 'paga-y-pierde-la-respuesta')
  // Por un momento, ni la consulta sabe qué pasó.
  server.visible = false
  await toPurchase(page)
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Todavía no pude confirmar el pago' })).toBeFocused()
  await expect(page.getByText(/No hace falta que lo repita/)).toBeVisible()
  await expect(page.locator('main')).not.toContainText(NEVER)
  const reference = (await page.locator('.order-number').textContent()) ?? ''
  expect(reference).toMatch(/Referencia DC-\d{4}/)
  expect(server.pays).toBe(1)
  await audit(page, 'pago sin confirmar')

  // La familia ve lo mismo: por confirmar.
  const family = await context.newPage()
  await family.goto('/?familia')
  await expect(family.locator('.pay-state')).toHaveText('Pago por confirmar')
  await family.close()

  // Una recarga: la página consulta la misma operación, sin pedir otro pago.
  server.visible = true
  await page.reload()
  await page.goto('/?familia')
  await expect(page.locator('.pay-state')).toHaveText('Pago de prueba registrado')
  await expect(page.getByText(reference.replace('Referencia ', ''))).toBeVisible()
  await expect(page.locator('.family__orders li')).toHaveCount(1)
  expect(server.pays).toBe(1)
  expect(server.checks).toBeGreaterThan(0)
})

test('pago incierto: «Consultar de nuevo» actualiza la pantalla sin cobrar otra vez', async ({ page, context }) => {
  const server = await fakeServer(context, 'paga-y-pierde-la-respuesta')
  await toPurchase(page)
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Todavía no pude confirmar el pago' })).toBeVisible()
  await page.getByRole('button', { name: 'Consultar de nuevo' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'El pago de prueba quedó registrado' })).toBeVisible()
  expect(server.pays).toBe(1)
})

test('pago rechazado: explica el motivo, no deja operación y no reintenta solo', async ({ page, context }) => {
  const server = await fakeServer(context, 'rechaza')
  await toPurchase(page)
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('alert')).toHaveText('No alcanza con lo que queda del permiso por ahora. No se cobró nada.')
  await expect(page.getByRole('button', { name: 'Sí, comprar' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Pedir de nuevo' })).toBeVisible()
  expect(server.pays).toBe(1)
  await audit(page, 'pago rechazado')
  await page.goto('/?familia')
  await expect(page.getByText('Todavía no hay operaciones.')).toBeVisible()
})

test('modo local: sin servidor que firme, la pantalla y la familia dicen que fue una simulación', async ({ page, context }) => {
  await context.route('**/api/pagar', (route) =>
    route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'firma-deshabilitada' }) }),
  )
  await toPurchase(page)
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Simulación lista' })).toBeFocused()
  await expect(page.getByText('Fue en este aparato. No se pagó nada y no se envió un pedido a la tienda.')).toBeVisible()
  await expect(page.locator('main')).not.toContainText(NEVER)
  await page.goto('/?familia')
  await expect(page.locator('.pay-state')).toHaveText('Simulación en este aparato')
})
