import { expect, test, type Page } from '@playwright/test'

// Recorrido principal en un celular de 360 px: portada, buscar escribiendo, comparar y llegar al
// enlace de la tienda. Las tiendas reales nunca se visitan en estas pruebas: sus direcciones se
// responden aquí mismo. Por eso estas pruebas no acreditan que la página de la tienda cargue.

test.beforeEach(async ({ context }) => {
  await context.route(/falabella\.com|paris\.cl|sodimac\.cl|wa\.me/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Tienda de prueba</title>' }),
  )
})

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, 'la página no debe moverse hacia el lado').toBeLessThanOrEqual(1)
}

async function write(page: Page, text: string) {
  await page.getByRole('button', { name: 'Prefiero escribir' }).click()
  await expect(page.getByLabel('Producto que busca')).toBeFocused()
  await page.getByLabel('Producto que busca').fill(text)
  await page.getByRole('button', { name: 'Buscar' }).click()
}

test('la portada cabe entera en la primera vista, en vertical y en horizontal', async ({ page }) => {
  for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 640, height: 320 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size)
    await page.goto('/')
    const label = `${size.width} × ${size.height}`
    await expect(page.getByRole('heading', { level: 1, name: 'Dónde Conviene' }), label).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Hablar con Javiera' }), label).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Prefiero escribir' }), label).toBeInViewport({ ratio: 1 })
    await noSideScroll(page)
    // La página se puede desplazar: no se bloquea el documento.
    const overflow = await page.evaluate(() => [getComputedStyle(document.documentElement).overflowY, getComputedStyle(document.body).overflowY])
    expect(overflow, label).not.toContain('hidden')
  }
})

test('la portada tiene un solo botón grande y los productos aparecen al pedirlos', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dónde Conviene' })).toBeFocused()
  await expect(page.locator('main').getByRole('button')).toHaveCount(2)
  await expect(page.getByRole('button', { name: /Hervidor/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Hoja de prueba/ })).toHaveCount(0)

  // Con Tab se llega al botón de voz y después a «Prefiero escribir».
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Hablar con Javiera' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Prefiero escribir' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Producto que busca')).toBeFocused()

  await page.keyboard.type('¿Qué tienen?')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Productos que puede comparar' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Hervidor/ })).toBeVisible()
  await noSideScroll(page)
})

test('busca escribiendo, compara y llega al enlace de la tienda', async ({ page, context }) => {
  await page.goto('/')
  await write(page, 'ando buscando el hervidor más barato')

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hervidor')
  const options = page.getByRole('list', { name: /Opciones, de menor a mayor/ }).getByRole('listitem')
  expect(await options.count()).toBeGreaterThanOrEqual(1)
  expect(await options.count()).toBeLessThanOrEqual(3)
  await expect(options.first()).toContainText('★ Opción 1')
  await expect(page.getByText('entre las tiendas revisadas')).toBeVisible()
  await noSideScroll(page)

  await options.first().getByRole('button', { name: /Elegir esta opción/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Resumen antes de ir a la tienda' })).toBeFocused()
  await noSideScroll(page)

  const link = page.getByRole('link', { name: /Ir a la tienda/ })
  const href = await link.getAttribute('href')
  expect(href).toMatch(/^https:\/\/www\.(falabella\.com|paris\.cl|sodimac\.cl)\//)
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', /noopener/)
  const domain = new URL(href!).hostname.replace(/^www\./, '')
  await expect(page.getByRole('heading', { name: `Va a ir a ${domain}` })).toBeVisible()

  const [storeTab] = await Promise.all([context.waitForEvent('page'), link.click()])
  await storeTab.close()
  await expect(page.getByText('La tienda se abrió en otra pestaña')).toBeVisible()
  await expect(page.getByText('Consejo para la próxima vez')).toBeVisible()
})

test('con un presupuesto, no afirma que alcanza si falta el despacho', async ({ page }) => {
  await page.goto('/')
  await write(page, 'tostador hasta 20 lucas')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tostador')
  await expect(page.getByText(/Para saber si le alcanza con \$20\.000, falta el despacho/)).toBeVisible()
  await expect(page.getByText('Hay opciones dentro de ese monto')).toHaveCount(0)
})

test('un número que no es plata no se toma como presupuesto', async ({ page }) => {
  await page.goto('/')
  await write(page, 'estufa de 2000 watts')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Estufa')
  await expect(page.getByText(/Usted dijo|le alcanza/)).toHaveCount(0)
})

test('si el producto no está en la revisión, lo dice y no inventa', async ({ page }) => {
  await page.goto('/')
  await write(page, 'refrigerador')
  await expect(page.getByText('No encontramos «refrigerador»')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Dónde Conviene' })).toBeVisible()
})

test('el aviso de la agente cabe sin deslizar y nada viaja antes del consentimiento', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.includes('/api/permiso-voz') || /elevenlabs|VoiceAssistant/.test(url)) outside.push(url)
  })

  for (const size of [{ width: 320, height: 568 }, { width: 360, height: 640 }]) {
    await page.setViewportSize(size)
    await page.goto('/')
    await page.getByRole('button', { name: 'Hablar con Javiera' }).click()

    // Paso 1: las instrucciones, con todo a la vista.
    const dialog = page.getByRole('dialog', { name: 'Hablar con la agente Javiera' })
    await expect(dialog).toContainText('Su voz no se graba ni se guarda')
    await expect(dialog).toContainText('ElevenLabs, una empresa de Estados Unidos')
    for (const button of await dialog.getByRole('button').all()) {
      await expect(button, `${size.width} × ${size.height}`).toBeInViewport({ ratio: 1 })
    }
    await dialog.getByRole('button', { name: /Continuar/ }).click()

    // Paso 2: la pregunta. El micrófono solo se enciende si la persona toca «Sí».
    const start = page.getByRole('dialog', { name: '¿Empezamos?' })
    await expect(start.getByRole('heading', { name: '¿Empezamos?' })).toBeFocused()
    for (const button of await start.getByRole('button').all()) {
      await expect(button, `${size.width} × ${size.height}`).toBeInViewport({ ratio: 1 })
    }
    await expect(start.getByRole('button')).toHaveCount(2)
    await expect(start.getByRole('button', { name: 'Sí, hablar con la agente' })).toBeVisible()
  }

  await page.getByRole('button', { name: 'Prefiero escribir' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByLabel('Producto que busca')).toBeFocused()
  // Escribirle a la agente es otra cosa que buscar: el aviso de adónde viaja el mensaje está junto al botón.
  await expect(page.getByRole('button', { name: 'Escribirle a la agente, sin micrófono' })).toBeVisible()
  await expect(page.getByText('su mensaje viaja a ElevenLabs')).toBeVisible()
  await page.getByLabel('Producto que busca').fill('tostador')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tostador')
  expect(outside, 'sin consentimiento no se carga la agente ni se contacta al proveedor').toEqual([])
})

test('al terminar el audio de las instrucciones, el aviso pasa solo a la pregunta', async ({ page }) => {
  // El audio se reemplaza por uno que termina al instante: se prueba el paso automático, no el sonido.
  await page.addInitScript(() => {
    window.HTMLMediaElement.prototype.play = function play() {
      setTimeout(() => this.dispatchEvent(new Event('ended')), 50)
      return Promise.resolve()
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Hablar con Javiera' }).click()
  await page.getByRole('button', { name: 'Escuchar las instrucciones' }).click()
  await expect(page.getByRole('heading', { name: '¿Empezamos?' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Sí, hablar con la agente' })).toBeVisible()
})

test('la página de privacidad explica los datos y permite borrarlos', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Privacidad' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Privacidad' })).toBeFocused()
  for (const title of [
    'Quién responde por sus datos',
    'Lo que nunca le pedimos',
    'Qué datos se usan y para qué',
    'Con qué permiso',
    'A quién llegan los datos',
    'Cómo cuidamos los datos',
    'Sus derechos',
    'Borrar mis datos',
  ]) {
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Borrar mis datos de este aparato' }).click()
  await expect(page.getByText('Se borró lo guardado en este aparato')).toBeVisible()
  await noSideScroll(page)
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

  // Se elige la última de las opciones marcadas con ★: con empate, también es «menor precio».
  const best = page.getByRole('listitem').filter({ hasText: '★' })
  await best.last().getByRole('button', { name: /Elegir esta opción/ }).click()
  const [storeTab] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: /Ir a la tienda/ }).click()])
  await storeTab.close()
  await expect(page.getByRole('region', { name: 'Prueba en curso' })).toBeHidden()

  await page.getByRole('button', { name: 'Hoja de prueba (equipo)' }).click()
  await expect(page.getByText('1 de 1 personas abrieron el enlace de la tienda con el menor precio publicado')).toBeVisible()
  await expect(page.getByRole('table')).toContainText('Sí, al menor precio')
  const saved = await page.evaluate(() => window.localStorage.getItem('comparador-voz:v1') ?? '')
  expect(saved).toContain('"choseCheapest":true')
  expect(saved).not.toMatch(/nombre|rut|correo/i)
})

test('la guía acompaña después del enlace, se retoma al volver y anota solo lo que la persona informa', async ({ page, context }) => {
  await page.goto('/')
  await write(page, 'hervidor')
  await page.getByRole('button', { name: /Elegir esta opción/ }).first().click()
  await page.getByRole('button', { name: 'Guíeme para comprar' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Guía para comprar' })).toBeFocused()
  await expect(page.getByText('revise que sea el modelo que eligió')).toBeVisible()
  await expect(page.getByText('Para volver aquí, busque la pestaña que dice Dónde Conviene')).toBeVisible()

  const [storeTab] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: /Abrir la tienda/ }).click()])
  await storeTab.close()
  await expect(page.getByRole('heading', { name: '¿En qué parte quedó?' })).toBeVisible()

  // Al recargar, la página retoma la guía donde quedó.
  await page.reload()
  await expect(page.getByRole('heading', { name: '¿En qué parte quedó?' })).toBeVisible()

  await page.getByRole('button', { name: 'En el despacho' }).click()
  await expect(page.getByText('Retiro en tienda: usted lo va a buscar')).toBeVisible()
  await page.getByRole('button', { name: 'Listo, ¿qué sigue?' }).click()
  await expect(page.getByText('Los datos de pago se escriben únicamente en la página oficial')).toBeVisible()
  await expect(page.getByText('El micrófono está apagado mientras usted paga')).toBeVisible()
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
  await page.getByRole('button', { name: /Elegir esta opción/ }).first().click()
  await page.getByRole('button', { name: 'Guíeme para comprar' }).click()
  await page.getByRole('button', { name: 'Practicar primero en la tienda de prueba' }).click()

  await expect(page.getByText('Tienda de prueba del equipo.')).toBeVisible()
  await expect(page.locator('input[type="text"], input[type="tel"], input[type="number"], input[type="password"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Agregar al carro' }).click()
  await page.getByRole('button', { name: 'Continuar con la compra' }).click()
  // Con despacho, el total pasa del presupuesto que dijo la persona.
  await expect(page.getByText(/El total pasa de los \$20\.000 que usted dijo/)).toBeVisible()
  await page.getByRole('radio', { name: /Retiro en tienda/ }).check()
  await expect(page.getByText(/El total pasa de los/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Ir al pago' }).click()
  await expect(page.getByText('El micrófono está apagado mientras usted paga')).toBeVisible()

  await page.getByRole('button', { name: 'Probar un pago rechazado' }).click()
  await expect(page.getByRole('heading', { name: /Pago de prueba rechazado/ })).toBeFocused()
  await page.getByRole('button', { name: 'Intentar el pago de nuevo' }).click()
  await page.getByRole('button', { name: 'Probar un pago que queda pendiente' }).click()
  await expect(page.getByText('no pague de nuevo todavía')).toBeVisible()
  await page.getByRole('button', { name: 'Intentar el pago de nuevo' }).click()
  await page.getByRole('button', { name: 'Confirmar el pago de prueba' }).click()
  await expect(page.getByText('Pedido confirmado por la tienda de prueba')).toBeVisible()

  const saved = JSON.parse(await page.evaluate(() => window.localStorage.getItem('comparador-voz:v1') ?? '{}'))
  expect(saved.purchases.map((item: { confirmedByStore: boolean }) => item.confirmedByStore)).toEqual([false, false, true])
  expect(saved.purchases.every((item: { test: boolean }) => item.test)).toBe(true)
})

test('se puede dejar la compra de prueba antes de autorizar el pago', async ({ page }) => {
  await page.goto('/')
  await write(page, 'hervidor')
  await page.getByRole('button', { name: /Elegir esta opción/ }).first().click()
  await page.getByRole('button', { name: 'Guíeme para comprar' }).click()
  await page.getByRole('button', { name: 'Practicar primero en la tienda de prueba' }).click()
  await page.getByRole('button', { name: 'Agregar al carro' }).click()
  await page.getByRole('button', { name: 'Continuar con la compra' }).click()
  await page.getByRole('button', { name: 'Ir al pago' }).click()
  await page.getByRole('button', { name: 'Dejar la compra: no se cobra nada' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Guía para comprar' })).toBeVisible()
  const saved = JSON.parse(await page.evaluate(() => window.localStorage.getItem('comparador-voz:v1') ?? '{}'))
  expect(saved.purchases).toEqual([])
})
