import { expect, test, type Page } from '@playwright/test'

// Recorrido completo en un celular: portada, buscar escribiendo, elegir una opción y comprarla en
// la misma página, sin salir nunca a la de una tienda. Cada pantalla debe caber entera, sin deslizar.
// Las tiendas reales nunca se visitan en estas pruebas: sus direcciones se responden aquí mismo.
// Por eso estas pruebas no acreditan que la página de la tienda cargue.

const TALK = 'Conversar con Javiera'
const PHONES = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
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
  await page.getByRole('button', { name: 'Escribir', exact: true }).click()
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

    await page.getByRole('button', { name: 'Escribir', exact: true }).click()
    await fits(page, 'escribir')
    await page.getByRole('button', { name: 'Ver qué productos hay' }).click()
    await fits(page, 'lista de productos')
    await page.getByRole('button', { name: /Tostador/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Le sirve esta?' })).toBeFocused()
    await fits(page, 'opción 1')
    await page.getByRole('button', { name: 'Ver otra opción' }).click()
    await fits(page, 'opción 2')
    await page.getByRole('button', { name: 'La quiero' }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeVisible()
    await fits(page, '¿Lo compro?')
    await page.getByRole('button', { name: 'Sí, comprar' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Simulación lista' })).toBeVisible()
    await fits(page, 'compra lista')
    // Nadie salió a la página de una tienda.
    expect(context.pages()).toHaveLength(1)
    await page.getByRole('button', { name: 'Volver al inicio' }).click()

    await page.getByRole('button', { name: 'Privacidad' }).click()
    for (let i = 0; i < 6; i += 1) {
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
    await expect(page.getByRole('heading', { level: 1, name: 'Nieto App' }), label).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: TALK }), label).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.cover__note'), label).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Escribir', exact: true }), label).toBeInViewport({ ratio: 1 })
    // Con zoom o letra grande la página se puede desplazar: no se bloquea el documento.
    const overflow = await page.evaluate(() => [getComputedStyle(document.documentElement).overflowY, getComputedStyle(document.body).overflowY])
    expect(overflow, label).not.toContain('hidden')
  }
})

test('la portada tiene un solo botón grande y todo se alcanza con el teclado', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Nieto App' })).toBeFocused()
  await expect(page.getByText('Conversar con Javiera', { exact: true })).toBeVisible()
  // Un solo botón principal, una alternativa discreta («Escribir») y el cuadro «Ver productos», para
  // quien prefiere tocar. El catálogo mismo aparece cuando la persona lo pide.
  await expect(page.locator('main .mic-ring, main .yes')).toHaveCount(1)
  await expect(page.locator('main .tile')).toHaveCount(1)
  await expect(page.locator('main .tile')).toHaveText('Ver productos')
  await expect(page.getByRole('button', { name: /Hervidor/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Hoja de prueba/ })).toHaveCount(0)
  await expect(page.locator('header, footer')).toHaveCount(0)

  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: TALK })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Escribir', exact: true })).toBeFocused()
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
  await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeFocused()
  await page.getByRole('button', { name: 'Sí, comprar' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Simulación lista' })).toBeFocused()
})

test('muestra una opción por pantalla, con la tienda, el precio y por qué mirarla', async ({ page, context }) => {
  await page.goto('/')
  await write(page, 'ando buscando el hervidor más barato')

  const card = page.getByRole('region', { name: 'Opción 1 de 3' })
  await expect(card).toContainText('Falabella')
  await expect(card).toContainText('$18.990')
  await expect(card).toContainText('El menor precio publicado entre estas opciones.')
  await expect(card).toContainText('Falta el despacho. Precio del 2 de diciembre.')
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(page.getByRole('list')).toHaveCount(0)

  await page.getByRole('button', { name: 'Ver otra opción' }).click()
  await expect(page.getByRole('region', { name: 'Opción 2 de 3' })).toContainText('Cuesta $3.000 más que la de menor precio.')
  await page.getByRole('button', { name: 'Ver otra opción' }).click()
  await page.getByRole('button', { name: 'Ver otra opción' }).click()
  await expect(page.getByRole('region', { name: 'Opción 1 de 3' })).toBeVisible()

  await page.getByRole('button', { name: 'La quiero' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeFocused()
  // Ningún enlace lleva a la página de la tienda: se compra aquí.
  await expect(page.locator('a[href*="falabella.com"]')).toHaveCount(0)
  expect(context.pages()).toHaveLength(1)
})

test('el detalle de un precio dice el modelo, dónde se publicó, las condiciones y la fecha, sin sacar a nadie de la página', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await write(page, 'hervidor')
  await expect(page.getByRole('heading', { level: 1, name: '¿Le sirve esta?' })).toBeFocused()
  await page.getByRole('button', { name: 'Ver detalle de este precio' }).focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'De dónde sale este precio' })).toBeFocused()
  for (const label of ['Modelo', 'Publicado en', 'Dirección de la página', 'Precio', 'Condiciones', 'Fecha de la revisión', 'Comparación']) {
    await expect(dialog.getByText(label, { exact: true })).toBeVisible()
  }
  await expect(dialog).toContainText('falabella.com')
  await expect(dialog).toContainText('despacho de prueba de $3.990, que no es la tarifa de la tienda')
  await expect(dialog).toContainText('No es un precio en vivo')
  await expect(dialog).toContainText('modelos parecidos, no el mismo producto')
  await expect(dialog).toContainText('no el del mercado')
  // La dirección se muestra como texto: no hay enlaces hacia la tienda.
  await expect(dialog.locator('a')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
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

test('nada viaja antes de aceptar el aviso; con el micrófono denegado, se sigue escribiendo', async ({ page }) => {
  const provider: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.includes('/api/permiso-voz') || /elevenlabs/.test(url)) provider.push(url)
  })
  // El navegador de la prueba niega el micrófono, como cuando la persona toca «No permitir».
  let micAsked = 0
  await page.exposeFunction('micAsked', () => (micAsked += 1))
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: () => {
        void (window as unknown as { micAsked: () => void }).micAsked()
        return Promise.reject(new DOMException('Sin permiso', 'NotAllowedError'))
      },
    })
  })
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.goto('/')
  expect(provider, 'al abrir la página no se contacta al proveedor').toEqual([])

  // Escribirle a la agente es otra cosa que buscar: la búsqueda es local, el mensaje viaja.
  await page.getByRole('button', { name: 'Escribir', exact: true }).click()
  await expect(page.getByText('Esta búsqueda se hace en su aparato. No se envía a nadie.')).toBeVisible()
  await page.getByRole('button', { name: 'Escribirle a Javiera' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Antes de escribirle' })).toBeFocused()
  await expect(page.getByText('su mensaje viaja a ElevenLabs')).toBeVisible()
  await fits(page, 'aviso antes de escribirle a la agente')
  expect(provider).toEqual([])
  await page.getByRole('button', { name: 'Volver al inicio' }).click()

  // Primer toque en el botón principal: el aviso dice quién procesa la voz, para qué y cuánto se guarda.
  await page.getByRole('button', { name: TALK }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Antes de conversar' })).toBeFocused()
  await expect(page.getByText(/su voz viaja a ElevenLabs, en Estados Unidos\. El audio no se graba\. La conversación escrita se guarda 1 día/)).toBeVisible()
  await fits(page, 'aviso antes de conversar')
  expect(micAsked, 'el micrófono no se pide antes de aceptar').toBe(0)
  expect(provider, 'antes de aceptar no se contacta al proveedor').toEqual([])

  // Después de aceptar, el navegador pide el micrófono. Aquí lo niega: se sigue escribiendo.
  await page.getByRole('button', { name: 'Aceptar y conversar' }).click()
  await expect(page.getByText('El micrófono no se pudo usar. Puede escribir aquí.')).toBeVisible()
  await expect(page.getByLabel('Producto que busca')).toBeFocused()
  expect(micAsked).toBe(1)
  await fits(page, 'escribir, con el aviso del micrófono')
  expect(provider, 'sin micrófono no se pide el permiso de voz').toEqual([])

  // Sin hablar, el recorrido completo se hace escribiendo y con el teclado.
  await page.keyboard.type('tostador')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: '¿Le sirve esta?' })).toBeFocused()
  await page.getByRole('button', { name: 'La quiero' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: '¿Lo compro?' })).toBeFocused()
  await expect(page.locator('.test-note')).toContainText('Compra de prueba: no se cobra dinero real')
  expect(provider).toEqual([])
})

test('la privacidad se lee en pantallas cortas y permite borrar los datos', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Privacidad' }).click()
  for (const title of ['No pedimos sus datos', 'En este aparato', 'Su voz', 'A quién llega', 'Lo que queda público', 'Sus derechos']) {
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeFocused()
    await page.getByRole('button', { name: /Siguiente/ }).click()
  }
  await expect(page.getByRole('heading', { level: 1, name: 'Borrar los datos de este aparato' })).toBeFocused()
  await page.getByRole('button', { name: 'Borrar los datos de este aparato' }).click()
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
  await page.getByRole('button', { name: 'Sí, comprar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Simulación lista' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Prueba en curso' })).toBeHidden()
  expect(context.pages()).toHaveLength(1)

  await page.goto('/?equipo')
  await page.getByRole('button', { name: 'Hoja de prueba (equipo)' }).click()
  await expect(page.getByText('1 de 1 personas compraron la opción de menor precio publicado')).toBeVisible()
  await expect(page.getByRole('table')).toContainText('Sí, al menor precio')
  const saved = await page.evaluate(() => window.localStorage.getItem('comparador-voz:v1') ?? '')
  expect(saved).toContain('"choseCheapest":true')
  expect(saved).not.toMatch(/nombre|rut|correo/i)
})
