import { expect, test, type Page } from '@playwright/test'

// Recorrido principal en un celular de 360 px: buscar, comparar y llegar a la tienda.
// Las tiendas reales nunca se visitan en estas pruebas: sus direcciones se responden aquí mismo.

test.beforeEach(async ({ context }) => {
  await context.route(/falabella\.com|paris\.cl|sodimac\.cl|wa\.me/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Tienda de prueba</title>' }),
  )
})

async function noSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, 'la página no debe moverse hacia el lado').toBeLessThanOrEqual(1)
}

test('busca escribiendo, compara y llega a la tienda', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere comprar?' })).toBeFocused()
  await noSideScroll(page)

  await page.getByLabel('Producto que busca').fill('ando buscando el hervidor más barato')
  await page.getByRole('button', { name: 'Buscar' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hervidor')
  const options = page.getByRole('list', { name: 'Opciones, de menor a mayor precio' }).getByRole('listitem')
  expect(await options.count()).toBeGreaterThanOrEqual(1)
  expect(await options.count()).toBeLessThanOrEqual(3)
  await expect(options.first()).toContainText('Opción 1: la de menor precio')
  await expect(page.getByRole('heading', { name: 'Por qué conviene la primera' })).toBeVisible()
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

test('si el producto no está en la revisión, lo dice y no inventa', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Producto que busca').fill('refrigerador')
  await page.getByLabel('Producto que busca').press('Enter')
  await expect(page.getByText('No encontramos «refrigerador»')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere comprar?' })).toBeVisible()
})

test('todo el recorrido se puede hacer solo con el teclado', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Producto que busca').focus()
  await page.keyboard.type('tostador')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tostador')

  const choose = page.getByRole('button', { name: /Elegir esta opción/ }).first()
  await choose.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Resumen antes de ir a la tienda' })).toBeFocused()
  await expect(page.getByRole('link', { name: /Ir a la tienda/ })).toBeVisible()
})

test('el micrófono parte apagado y nada viaja antes del consentimiento', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.includes('/api/permiso-voz') || /elevenlabs/.test(url)) outside.push(url)
  })

  await page.goto('/')
  await expect(page.getByText('Micrófono apagado.')).toBeVisible()
  await page.getByRole('button', { name: 'Hablar con Javiera' }).click()

  const dialog = page.getByRole('dialog', { name: '¿Quiere hablarle al asistente?' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('Su voz no se graba ni se guarda')
  await expect(dialog).toContainText('ElevenLabs, una empresa de Estados Unidos')

  const yes = dialog.getByRole('button', { name: 'Sí, usar el micrófono' })
  const no = dialog.getByRole('button', { name: 'No, prefiero escribir' })
  const yesBox = await yes.boundingBox()
  const noBox = await no.boundingBox()
  expect(Math.round(noBox!.height)).toBeGreaterThanOrEqual(Math.round(yesBox!.height))
  expect(Math.round(noBox!.width)).toBe(Math.round(yesBox!.width))

  await no.click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Micrófono apagado.')).toBeVisible()
  expect(outside, 'sin consentimiento no se pide permiso de voz ni se contacta a ElevenLabs').toEqual([])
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

test('la hoja de prueba pide el consentimiento y anota el intento sin nombres', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Hoja de prueba (equipo)' }).click()
  const start = page.getByRole('button', { name: 'Empezar: persona 1, intento 1' })
  await expect(start).toBeDisabled()
  await page.getByRole('checkbox', { name: /La persona aceptó participar/ }).check()
  await start.click()

  await expect(page.getByRole('region', { name: 'Prueba en curso' })).toContainText('persona 1, intento 1')
  await page.getByRole('button', { name: /Hervidor/ }).click()
  await page.getByRole('button', { name: /Elegir esta opción/ }).first().click()
  const [storeTab] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: /Ir a la tienda/ }).click()])
  await storeTab.close()
  await expect(page.getByRole('region', { name: 'Prueba en curso' })).toBeHidden()

  await page.getByRole('button', { name: 'Hoja de prueba (equipo)' }).click()
  await expect(page.getByText('1 de 1 personas encontraron la opción más barata')).toBeVisible()
  await expect(page.getByRole('table')).toContainText('Sí, a la más barata')
  const saved = await page.evaluate(() => window.localStorage.getItem('comparador-voz:v1') ?? '')
  expect(saved).toContain('"ageRange":"70 a 79"')
  expect(saved).not.toMatch(/nombre|rut|correo/i)
})
