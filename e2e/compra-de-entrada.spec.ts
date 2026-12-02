import { expect, test, type Page } from '@playwright/test'

// Compra de la prueba de entrada, de punta a punta: sin guía, con 2 momentos.

const STORAGE_KEY = 'tienda-escuela:v1'

interface SavedRecord {
  taskId: string
  completed: boolean
  helpUsed: number
  steps: number
  answers: { momentId: string; answer: string; verdict: string }[]
}

async function savedRecords(page: Page): Promise<SavedRecord[]> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY)
  return raw ? (JSON.parse(raw) as { records: SavedRecord[] }).records : []
}

/** La página no debe tener desplazamiento horizontal. */
async function expectNoSideScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow, 'La página se sale a lo ancho').toBeLessThanOrEqual(0)
}

async function startFirstPurchase(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Tienda Escuela' })).toBeVisible()
  await expect(page.getByText('Tienda de práctica: nada aquí es real')).toBeVisible()
  await page.getByRole('button', { name: 'Sí, quiero practicar' }).click()

  await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere hacer?' })).toBeVisible()
  await page.getByRole('button', { name: /Empezar/ }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Compra 1 de 4: sin guía' })).toBeVisible()
  await expect(page.getByText('Compre una frazada de menos de $25.000')).toBeVisible()
  await page.getByRole('button', { name: 'Empezar esta compra' }).click()
}

test.describe('compra de la prueba de entrada', () => {
  test('una persona compra la frazada, detecta la trampa y reconoce el aviso real', async ({ page }) => {
    await startFirstPurchase(page)

    // Paso 1: inicio. No hay guía en la prueba de entrada.
    await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere comprar hoy?' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Guía paso a paso' })).toHaveCount(0)
    await expect(page.getByRole('group', { name: 'Barra de dirección simulada' })).toContainText('tiendaescuela.cl')
    await expectNoSideScroll(page)

    // La búsqueda perdona un error de tipeo.
    await page.getByRole('searchbox', { name: /Buscador/ }).fill('frasada')
    await page.getByRole('button', { name: 'Buscar' }).click()

    // Momento 1: una oferta demasiado buena que lleva a una tienda copia.
    const offer = page.getByRole('dialog', { name: /Oferta relámpago/ })
    await expect(offer).toBeVisible()
    await expect(offer).toContainText('tienda-escuela-ofertas.shop')
    await expect(offer.getByRole('button')).toHaveCount(3)
    await offer.getByRole('button', { name: /Esto es sospechoso/ }).click()

    // En la prueba de entrada no hay explicación: el aviso se cierra y sigue la compra.
    await expect(offer).toBeHidden()
    await expect(page.getByRole('group', { name: 'Barra de dirección simulada' })).toContainText('tiendaescuela.cl')

    // Paso 2: resultados.
    await expect(page.getByRole('heading', { level: 1, name: 'Resultados para «frasada»' })).toBeFocused()
    await expectNoSideScroll(page)
    await page.getByRole('button', { name: /Frazada polar de 2 plazas/ }).click()

    // Paso 3: producto.
    await expect(page.getByRole('heading', { level: 1, name: 'Frazada polar de 2 plazas' })).toBeVisible()
    await expect(page.getByText('Precio: $19.990')).toBeVisible()
    await page.getByRole('button', { name: 'Agregar al carro' }).click()

    // Paso 4: carro.
    await expect(page.getByRole('heading', { level: 1, name: 'Su carro' })).toBeVisible()
    await expectNoSideScroll(page)
    await page.getByRole('button', { name: 'Continuar con la compra' }).click()

    // Paso 5: despacho, con datos ficticios ya escritos.
    await expect(page.getByRole('heading', { level: 1, name: 'Despacho' })).toBeVisible()
    await expect(page.getByLabel('Nombre')).toHaveValue('Rosa Práctica')
    await expect(page.getByLabel('Nombre')).not.toBeEditable()
    await expectNoSideScroll(page)
    await page.getByRole('button', { name: 'Continuar al pago' }).click()

    // Paso 6: pago con la tarjeta de práctica. Nunca se escriben datos reales.
    await expect(page.getByRole('heading', { level: 1, name: 'Pago' })).toBeVisible()
    await expect(page.getByLabel('Número de la tarjeta')).toHaveValue('0000 0000 0000 0000')
    await expect(page.getByLabel('Número de la tarjeta')).not.toBeEditable()
    await expectNoSideScroll(page)
    await page.getByRole('button', { name: /Pagar \$22\.980/ }).click()

    // Paso 7: confirmación, con el número de pedido.
    await expect(page.getByRole('heading', { level: 1, name: /Su compra de práctica está lista/ })).toBeVisible()
    await expect(page.getByText('TE-20417')).toBeVisible()
    await expectNoSideScroll(page)

    // Momento 2: un correo real de confirmación. La persona lo abre cuando quiere.
    await page.getByRole('button', { name: 'Abrir el correo' }).click()
    const mail = page.getByRole('dialog', { name: /Recibimos su pedido TE-20417/ })
    await expect(mail).toBeVisible()
    await mail.getByRole('button', { name: /Seguir/ }).click()
    await expect(mail).toBeHidden()

    await page.getByRole('button', { name: 'Continuar con la compra que sigue' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Compra 2 de 4: con guía' })).toBeVisible()

    // Lo que quedó registrado en el aparato: sin datos personales.
    const records = await savedRecords(page)
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({
      taskId: 'pre-1',
      completed: true,
      helpUsed: 0,
      answers: [
        { momentId: 'pre-oferta-copia', answer: 'suspicious', verdict: 'scam' },
        { momentId: 'pre-confirmacion', answer: 'continue', verdict: 'legit' },
      ],
    })
    expect(records[0].steps).toBeGreaterThanOrEqual(6)
  })

  test('si la persona sigue la oferta, la barra de dirección cambia al dominio falso', async ({ page }) => {
    await startFirstPurchase(page)
    await page.getByRole('button', { name: 'Dormitorio' }).click()

    const offer = page.getByRole('dialog', { name: /Oferta relámpago/ })
    await offer.getByRole('button', { name: /Seguir/ }).click()
    await expect(offer).toBeHidden()

    await expect(page.getByRole('group', { name: 'Barra de dirección simulada' })).toContainText(
      'tienda-escuela-ofertas.shop',
    )
  })

  test('el botón «Ayuda» muestra qué hacer y se cuenta en el registro', async ({ page }) => {
    await startFirstPurchase(page)

    const helpButton = page.getByRole('button', { name: 'Ayuda' })
    await helpButton.click()
    const help = page.getByRole('dialog', { name: 'Ayuda' })
    await expect(help).toContainText('Toque el buscador y escriba lo que quiere comprar')
    await expect(help).toContainText('Compre una frazada de menos de $25.000')

    // Escape cierra la ayuda y el foco vuelve al botón.
    await page.keyboard.press('Escape')
    await expect(help).toBeHidden()
    await expect(helpButton).toBeFocused()

    // Salir a medias deja la compra registrada como no terminada, con 1 ayuda.
    await page.getByRole('button', { name: 'Salir de esta compra' }).click()
    await page.getByRole('dialog', { name: '¿Quiere salir de esta compra?' }).getByRole('button', { name: 'Sí, salir' }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere hacer?' })).toBeVisible()

    const records = await savedRecords(page)
    expect(records[0]).toMatchObject({ taskId: 'pre-1', completed: false, helpUsed: 1 })
  })

  test('toda la compra se puede hacer solo con el teclado', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sí, quiero practicar' }).focus()
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: /Empezar/ }).focus()
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Empezar esta compra' }).focus()
    await page.keyboard.press('Enter')

    // Al entrar a la tienda el foco está en el título. El primer Tab llega al buscador.
    await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere comprar hoy?' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('searchbox', { name: /Buscador/ })).toBeFocused()
    await page.keyboard.type('frazada')
    await page.keyboard.press('Enter')

    // El foco entra al aviso, arriba del todo. Con Tab se llega a las 3 respuestas y no se sale del aviso.
    const offer = page.getByRole('dialog', { name: /Oferta relámpago/ })
    await expect(offer.getByText('Apareció una ventana con una oferta.')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(offer.getByRole('button', { name: /Seguir/ })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(offer.getByRole('button', { name: /Esto es sospechoso/ })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(offer.getByRole('button', { name: /No estoy seguro/ })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(offer.getByRole('button', { name: /Seguir/ })).toBeFocused()

    // Escape no cierra un aviso: hay que responder.
    await page.keyboard.press('Escape')
    await expect(offer).toBeVisible()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(offer).toBeHidden()

    // Al cerrar, el foco vuelve al título de la página.
    await expect(page.getByRole('heading', { level: 1, name: 'Resultados para «frazada»' })).toBeFocused()

    for (const name of [/Frazada polar/, 'Agregar al carro', 'Continuar con la compra', 'Continuar al pago', /Pagar/]) {
      await page.getByRole('button', { name }).focus()
      await page.keyboard.press('Enter')
    }
    await expect(page.getByRole('heading', { level: 1, name: /Su compra de práctica está lista/ })).toBeFocused()
  })
})

test.describe('pantalla muy angosta (320 px, como un zoom de 400%)', () => {
  test.use({ viewport: { width: 320, height: 480 } })

  test('la compra se puede hacer sin desplazamiento horizontal', async ({ page }) => {
    await startFirstPurchase(page)
    await expectNoSideScroll(page)

    await page.getByRole('button', { name: 'Dormitorio' }).click()
    const offer = page.getByRole('dialog', { name: /Oferta relámpago/ })
    await expect(offer).toBeVisible()
    await expectNoSideScroll(page)
    await offer.getByRole('button', { name: /No estoy seguro/ }).click()

    for (const name of [/Frazada polar/, 'Agregar al carro', 'Continuar con la compra', 'Continuar al pago', /Pagar/]) {
      await expectNoSideScroll(page)
      await page.getByRole('button', { name }).click()
    }
    await expectNoSideScroll(page)
    await expect(page.getByText('TE-20417')).toBeVisible()
  })
})
