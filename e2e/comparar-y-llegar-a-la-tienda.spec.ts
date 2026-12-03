import { expect, test, type Page } from '@playwright/test'

// Recorrido completo en un celular: portada, buscar escribiendo, elegir una opción, guía para
// comprar y tienda de prueba. Cada pantalla debe caber entera, sin deslizar.
// Las tiendas reales nunca se visitan en estas pruebas: sus direcciones se responden aquí mismo.
// Por eso estas pruebas no acreditan que la página de la tienda cargue.

const TALK = 'Toque para hablar con Javiera'
const PHONES = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
]

test.beforeEach(async ({ context }) => {
  await context.route(/falabella\.com|paris\.cl|sodimac\.cl|wa\.me/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Tienda de prueba</title>' }),
  )
})

/** La pantalla cabe entera: no se desliza hacia abajo ni hacia el lado. */
async function fits(page: Page, where: string) {
  const size = page.viewportSize()!
  // Se mide con la fuente de la página ya cargada, como la ve la persona.
  await page.evaluate(() => document.fonts.ready)
  const overflow = await page.evaluate(() => ({
    down: document.documentElement.scrollHeight - window.innerHeight,
    side: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }))
  expect.soft(overflow.down, `${where} (${size.width} × ${size.height}) no debe deslizarse hacia abajo`).toBeLessThanOrEqual(1)
  expect.soft(overflow.side, `${where} (${size.width} × ${size.height}) no debe deslizarse hacia el lado`).toBeLessThanOrEqual(1)
}

async function write(page: Page, text: string) {
  await page.getByRole('button', { name: 'Prefiero escribir' }).click()
  await expect(page.getByLabel('Producto que busca')).toBeFocused()
  await page.getByLabel('Producto que busca').fill(text)
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
}

test('ninguna pantalla del recorrido se desliza, en tres tamaños de celular', async ({ page, context }) => {
  for (const size of PHONES) {
    await page.setViewportSize(size)
    await page.goto('/')
    await page.evaluate(() => window.localStorage.clear())
    await page.goto('/')
    await fits(page, 'portada')

    await page.getByRole('button', { name: 'Prefiero escribir' }).click()
    await fits(page, 'escribir')
    await page.getByRole('button', { name: 'Ver qué productos hay' }).click()
    await fits(page, 'lista de productos')
    await page.getByRole('button', { name: /Tostador/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Le sirve esta?' })).toBeFocused()
    await fits(page, 'opción 1')
    await page.getByRole('button', { name: 'Ver otra opción' }).click()
    await fits(page, 'opción 2')
    await page.getByRole('button', { name: 'La quiero' }).click()
    await fits(page, 'guía: antes de abrir la tienda')

    await page.getByRole('button', { name: 'Dudas' }).click()
    await fits(page, 'dudas')
    await page.getByRole('button', { name: '¿Qué es retiro en tienda?' }).click()
    await fits(page, 'respuesta a una duda')
    await page.getByRole('button', { name: 'Entendí' }).click()

    await page.getByRole('button', { name: 'Practicar primero' }).click()
    await fits(page, 'tienda de prueba: producto')
    await page.getByRole('button', { name: 'Agregar al carro' }).click()
    await fits(page, 'tienda de prueba: carro')
    await page.getByRole('button', { name: 'Continuar' }).click()
    await fits(page, 'tienda de prueba: despacho')
    await page.getByRole('button', { name: 'Ir al pago' }).click()
    await fits(page, 'tienda de prueba: pago')
    await page.getByRole('button', { name: 'Confirmar el pago de prueba' }).click()
    await fits(page, 'tienda de prueba: resultado')
    await page.getByRole('button', { name: 'Terminar la práctica' }).click()

    const [storeTab] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: /Abrir/ }).click()])
    await storeTab.close()
    await fits(page, 'guía: ¿en qué parte quedó?')
    for (const step of ['En el carro', 'En el despacho', 'En el pago']) {
      await page.getByRole('button', { name: step, exact: true }).click()
      await fits(page, `guía: ${step}`)
      await page.getByRole('button', { name: 'Otro paso' }).click()
    }
    await page.getByRole('button', { name: 'Ya pasé por el pago' }).click()
    await fits(page, 'guía: ¿cómo le fue?')
    await page.getByRole('button', { name: 'Quedó pendiente' }).click()
    await fits(page, 'guía: qué hacer ahora')
    await page.getByRole('button', { name: 'Buscar otro producto' }).click()

    await page.getByRole('button', { name: 'Privacidad' }).click()
    for (let i = 0; i < 5; i += 1) {
      await fits(page, `privacidad ${i + 1}`)
      await page.getByRole('button', { name: /Siguiente/ }).click()
    }
    await fits(page, 'privacidad: borrar mis datos')
  }
})

test('la portada cabe entera también en horizontal, y no bloquea el desplazamiento', async ({ page }) => {
  for (const size of [{ width: 640, height: 320 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size)
    await page.goto('/')
    const label = `${size.width} × ${size.height}`
    await expect(page.getByRole('heading', { level: 1, name: 'Dónde Conviene' }), label).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: TALK }), label).toBeInViewport({ ratio: 1 })
    await expect(page.getByText('Su voz no se graba'), label).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Prefiero escribir' }), label).toBeInViewport({ ratio: 1 })
    // Con zoom o letra grande la página se puede desplazar: no se bloquea el documento.
    const overflow = await page.evaluate(() => [getComputedStyle(document.documentElement).overflowY, getComputedStyle(document.body).overflowY])
    expect(overflow, label).not.toContain('hidden')
  }
})

test('la portada tiene un solo botón grande y todo se alcanza con el teclado', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dónde Conviene' })).toBeFocused()
  await expect(page.getByText('Toque para hablar', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Hervidor/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Hoja de prueba/ })).toHaveCount(0)
  await expect(page.locator('header, footer')).toHaveCount(0)

  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: TALK })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Prefiero escribir' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Producto que busca')).toBeFocused()

  await page.keyboard.type('¿Qué tienen?')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: '¿Cuál busca?' })).toBeFocused()
  await page.getByRole('button', { name: /Hervidor/ }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: '¿Le sirve esta?' })).toBeFocused()
  await page.getByRole('button', { name: 'La quiero' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: /^Vamos a / })).toBeFocused()
  await expect(page.getByRole('link', { name: /Abrir/ })).toBeVisible()
})

test('muestra una opción por pantalla, con la tienda, el precio y por qué mirarla', async ({ page, context }) => {
  await page.goto('/')
  await write(page, 'ando buscando el hervidor más barato')

  const card = page.getByRole('region', { name: 'Opción 1 de 3' })
  await expect(card).toContainText('Falabella')
  await expect(card).toContainText('$18.990')
  await expect(card).toContainText('La de menor precio: $3.000 menos que la siguiente.')
  await expect(card).toContainText('Más el despacho. Precio del 2 de diciembre.')
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(page.getByRole('list')).toHaveCount(0)

  await page.getByRole('button', { name: 'Ver otra opción' }).click()
  await expect(page.getByRole('region', { name: 'Opción 2 de 3' })).toContainText('Cuesta $3.000 más que la de menor precio.')
  await page.getByRole('button', { name: 'Ver otra opción' }).click()
  await page.getByRole('button', { name: 'Ver otra opción' }).click()
  await expect(page.getByRole('region', { name: 'Opción 1 de 3' })).toBeVisible()

  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Vamos a Falabella' })).toBeFocused()
  const link = page.getByRole('link', { name: /Abrir falabella\.com/ })
  await expect(link).toHaveAttribute('href', /^https:\/\/www\.falabella\.com\//)
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', /noopener/)
  const [storeTab] = await Promise.all([context.waitForEvent('page'), link.click()])
  await storeTab.close()
  await expect(page.getByRole('heading', { level: 1, name: '¿En qué parte quedó?' })).toBeFocused()
})

test('con un presupuesto, no afirma que alcanza si falta el despacho', async ({ page }) => {
  await page.goto('/')
  await write(page, 'tostador hasta 20 lucas')
  await expect(page.getByText(/Para saber si le alcanza con \$20\.000, falta el despacho/)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Opción 1 de 3' })).toContainText(/Mismo precio que (Paris|Falabella)\./)
})

test('un número que no es plata no se toma como presupuesto', async ({ page }) => {
  await page.goto('/')
  await write(page, 'estufa de 2000 watts')
  await expect(page.getByRole('heading', { level: 1, name: '¿Le sirve esta?' })).toBeFocused()
  await expect(page.getByText(/Usted dijo|le alcanza/)).toHaveCount(0)
})

test('si el producto no está en la revisión, lo dice y no inventa', async ({ page }) => {
  await page.goto('/')
  await write(page, 'refrigerador')
  await expect(page.getByText('No encontramos «refrigerador»')).toBeVisible()
  await expect(page.getByLabel('Producto que busca')).toBeVisible()
})

test('nada viaja antes de tocar el micrófono; sin permiso, se sigue escribiendo', async ({ page }) => {
  const provider: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.includes('/api/permiso-voz') || /elevenlabs/.test(url)) provider.push(url)
  })
  // El navegador de la prueba niega el micrófono, como cuando la persona toca «No permitir».
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: () => Promise.reject(new DOMException('Sin permiso', 'NotAllowedError')),
    })
  })
  await page.goto('/')
  // El aviso sobre la voz está escrito junto al micrófono, antes de tocar.
  await expect(page.getByText('Su voz no se graba. Nuestra agente la transcribe para poder ayudarle.')).toBeVisible()
  expect(provider, 'antes de tocar el micrófono no se contacta al proveedor').toEqual([])

  await page.getByRole('button', { name: TALK }).click()
  await expect(page.getByText('El micrófono no se pudo usar. Puede escribir aquí.')).toBeVisible()
  await expect(page.getByLabel('Producto que busca')).toBeFocused()
  await fits(page, 'escribir, con el aviso del micrófono')
  expect(provider, 'sin micrófono no se pide el permiso de voz').toEqual([])

  // Escribirle a la agente es otra cosa que buscar: primero se explica adónde viaja el mensaje.
  await page.getByRole('button', { name: 'Escribirle a Javiera' }).click()
  await expect(page.getByText('su mensaje viaja a ElevenLabs')).toBeVisible()
  await fits(page, 'aviso antes de escribirle a la agente')
  expect(provider).toEqual([])
  await page.getByRole('button', { name: 'No, volver' }).click()
  await expect(page.getByLabel('Producto que busca')).toBeFocused()
})

test('la privacidad se lee en pantallas cortas y permite borrar los datos', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Privacidad' }).click()
  for (const title of ['No pedimos sus datos', 'Su voz', 'A quién llega', 'Su permiso', 'Sus derechos']) {
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeFocused()
    await page.getByRole('button', { name: /Siguiente/ }).click()
  }
  await expect(page.getByRole('heading', { level: 1, name: 'Borrar mis datos' })).toBeFocused()
  await page.getByRole('button', { name: 'Borrar mis datos de este aparato' }).click()
  await expect(page.getByText('Se borró lo guardado en este aparato')).toBeVisible()
})

test('la hoja de prueba cuenta el empate como menor precio y no anota nombres', async ({ page, context }) => {
  await page.goto('/?equipo')
  await page.getByRole('button', { name: 'Hoja de prueba (equipo)' }).click()
  const start = page.getByRole('button', { name: 'Empezar: persona 1, intento 1' })
  await expect(start).toBeDisabled()
  await page.getByRole('checkbox', { name: /La persona aceptó participar/ }).check()
  await start.click()

  await expect(page.getByRole('region', { name: 'Prueba en curso' })).toContainText('persona 1, intento 1')
  await write(page, 'tostador')
  // Se elige la segunda opción, que está empatada con la primera: también es «menor precio».
  await page.getByRole('button', { name: 'Ver otra opción' }).click()
  await expect(page.getByRole('region', { name: 'Opción 2 de 3' })).toContainText('Mismo precio que')
  await page.getByRole('button', { name: 'La quiero' }).click()
  const [storeTab] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: /Abrir/ }).click()])
  await storeTab.close()
  await expect(page.getByRole('region', { name: 'Prueba en curso' })).toBeHidden()

  await page.getByRole('button', { name: 'Dejé la compra' }).click()
  await page.getByRole('button', { name: 'Buscar otro producto' }).click()
  await page.getByRole('button', { name: 'Hoja de prueba (equipo)' }).click()
  await expect(page.getByText('1 de 1 personas abrieron el enlace de la tienda con el menor precio publicado')).toBeVisible()
  await expect(page.getByRole('table')).toContainText('Sí, al menor precio')
  const saved = await page.evaluate(() => window.localStorage.getItem('comparador-voz:v1') ?? '')
  expect(saved).toContain('"choseCheapest":true')
  expect(saved).not.toMatch(/nombre|rut|correo/i)
})

test('la guía se retoma al volver y anota solo lo que la persona informa', async ({ page, context }) => {
  await page.goto('/')
  await write(page, 'hervidor')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByText('revise que sea el modelo que eligió')).toBeVisible()
  await expect(page.getByText('Para volver aquí, busque la pestaña Dónde Conviene')).toBeVisible()

  const [storeTab] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: /Abrir/ }).click()])
  await storeTab.close()
  await expect(page.getByRole('heading', { level: 1, name: '¿En qué parte quedó?' })).toBeVisible()

  // Al recargar, la página retoma la guía donde quedó.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: '¿En qué parte quedó?' })).toBeVisible()

  await page.getByRole('button', { name: 'En el despacho', exact: true }).click()
  await page.getByRole('button', { name: 'Listo, ¿qué sigue?' }).click()
  await expect(page.getByText('Los datos de pago se escriben únicamente en la página oficial')).toBeVisible()
  await expect(page.getByText('Micrófono apagado.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Hablar con Javiera' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Ya pasé por el pago' }).click()
  await page.getByRole('button', { name: 'Quedó pendiente' }).click()
  await expect(page.getByText('No pague de nuevo todavía')).toBeVisible()

  const saved = JSON.parse(await page.evaluate(() => window.localStorage.getItem('comparador-voz:v1') ?? '{}'))
  expect(saved.purchases).toEqual([
    expect.objectContaining({ test: false, clickedOut: true, declared: 'pendiente', confirmedByStore: null }),
  ])
  expect(JSON.stringify(saved)).not.toMatch(/tarjeta|clave|rut/i)
})

test('en la tienda de prueba se ensaya un pago rechazado, uno pendiente y uno aprobado, sin dinero real', async ({ page }) => {
  await page.goto('/')
  await write(page, 'tostador hasta 20 lucas')
  await page.getByRole('button', { name: 'La quiero' }).click()
  await page.getByRole('button', { name: 'Practicar primero' }).click()

  await expect(page.getByText('Tienda de prueba: no se cobra nada')).toBeVisible()
  await expect(page.locator('input[type="text"], input[type="tel"], input[type="number"], input[type="password"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Agregar al carro' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  // Con despacho, el total pasa del presupuesto que dijo la persona.
  await expect(page.getByText(/Pasa de los \$20\.000 que usted dijo/)).toBeVisible()
  await page.getByRole('radio', { name: /Retiro/ }).check()
  await expect(page.getByText(/Pasa de los/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Ir al pago' }).click()
  await expect(page.getByText('Revise el total y confirme usted.')).toBeVisible()

  await page.getByRole('button', { name: 'Pago rechazado' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /Pago de prueba rechazado/ })).toBeFocused()
  await page.getByRole('button', { name: 'Intentar el pago de nuevo' }).click()
  await page.getByRole('button', { name: 'Pago pendiente' }).click()
  await expect(page.getByText('no pague de nuevo todavía')).toBeVisible()
  await page.getByRole('button', { name: 'Intentar el pago de nuevo' }).click()
  await page.getByRole('button', { name: 'Confirmar el pago de prueba' }).click()
  await expect(page.getByText('Pedido confirmado por la tienda de prueba')).toBeVisible()

  const saved = JSON.parse(await page.evaluate(() => window.localStorage.getItem('comparador-voz:v1') ?? '{}'))
  expect(saved.purchases.map((item: { confirmedByStore: boolean }) => item.confirmedByStore)).toEqual([false, false, true])

  // Se puede dejar la compra antes de autorizar el pago.
  await page.getByRole('button', { name: 'Terminar la práctica' }).click()
  await page.getByRole('button', { name: 'Practicar primero' }).click()
  await page.getByRole('button', { name: 'Agregar al carro' }).click()
  await page.getByRole('button', { name: 'Dejar la compra' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /^Vamos a / })).toBeVisible()
})
