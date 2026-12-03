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

test('la portada tiene un solo botón grande y los productos aparecen al pedirlos', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dónde Conviene' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Hablar con Javiera' })).toBeInViewport()
  await expect(page.getByText('¿Qué tienen en el catálogo?')).toBeVisible()
  await expect(page.getByText('El micrófono está apagado')).toBeVisible()
  await expect(page.getByRole('button', { name: /Hervidor/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Escuchar/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Hoja de prueba/ })).toHaveCount(0)
  await noSideScroll(page)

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

test('nada viaja antes del consentimiento y se puede seguir sin Javiera', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.includes('/api/permiso-voz') || /elevenlabs|VoiceAssistant/.test(url)) outside.push(url)
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Hablar con Javiera' }).click()

  const dialog = page.getByRole('dialog', { name: '¿Quiere hablarle al asistente?' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('Su voz no se graba ni se guarda')
  await expect(dialog).toContainText('ElevenLabs, una empresa de Estados Unidos')
  await expect(dialog).toContainText('Buscar sin Javiera no envía nada')

  const yes = dialog.getByRole('button', { name: 'Sí, usar el micrófono' })
  const chat = dialog.getByRole('button', { name: 'Escribirle a Javiera, sin micrófono' })
  const no = dialog.getByRole('button', { name: 'No, prefiero buscar sin Javiera' })
  const yesBox = await yes.boundingBox()
  for (const button of [chat, no]) {
    const box = await button.boundingBox()
    expect(Math.round(box!.height)).toBeGreaterThanOrEqual(Math.round(yesBox!.height))
    expect(Math.round(box!.width)).toBe(Math.round(yesBox!.width))
  }

  await no.click()
  await expect(dialog).toBeHidden()
  await expect(page.getByLabel('Producto que busca')).toBeFocused()
  await page.getByLabel('Producto que busca').fill('tostador')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tostador')
  expect(outside, 'sin consentimiento no se carga la asistente ni se contacta al proveedor').toEqual([])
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
