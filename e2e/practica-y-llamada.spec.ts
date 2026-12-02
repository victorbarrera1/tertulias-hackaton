import { expect, test, type Page } from '@playwright/test'

// Práctica con guía (con explicación después de cada aviso), atajo de repetición
// para la demostración y modo llamada.

const STORAGE_KEY = 'tienda-escuela:v1'

/** Deja la app como si la persona ya hubiera aceptado practicar. */
async function acceptConsent(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Sí, quiero practicar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere hacer?' })).toBeVisible()
}

async function savedRecordCount(page: Page): Promise<number> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY)
  return raw ? (JSON.parse(raw) as { records: unknown[] }).records.length : 0
}

test.describe('práctica con guía', () => {
  test('el guía resalta dónde tocar y cada aviso se explica con señales numeradas', async ({ page }) => {
    await acceptConsent(page)

    // «?compra=2» abre la compra 2 en modo repetición: no cambia el avance.
    await page.goto('/?compra=2')
    await expect(page.getByRole('heading', { level: 1, name: 'Compra 2 de 4: con guía' })).toBeVisible()
    await expect(page.getByText('Repetición: esta compra no cambia su avance.')).toBeVisible()
    await page.getByRole('button', { name: 'Empezar esta compra' }).click()

    // El guía: caja con la instrucción, botón «Repetir» y el buscador resaltado con texto.
    const guide = page.getByRole('region', { name: 'Guía paso a paso' })
    await expect(guide).toContainText('Toque el buscador y escriba lo que quiere comprar')
    await expect(guide.getByRole('button', { name: 'Repetir' })).toBeVisible()
    await expect(page.locator('[data-guide="search"]')).toContainText('Toque aquí')

    await page.getByRole('searchbox', { name: /Buscador/ }).fill('hervidor')
    await page.getByRole('button', { name: 'Buscar' }).click()

    // Aviso 1: una página que ofrece un premio. La barra de dirección muestra otro dominio.
    const prize = page.getByRole('dialog', { name: /Usted ganó una gift card/ })
    await expect(prize).toBeVisible()
    await expect(prize.getByRole('group', { name: 'Barra de dirección simulada' })).toContainText(
      'premios-tiendaescuela.top',
    )
    await prize.getByRole('button', { name: /Seguir/ }).click()

    // La explicación: ✗ con palabras y sin culpar, con el foco en el resultado.
    const verdict = prize.getByText('Esta vez era una trampa. No pasa nada: aquí se practica y no se pierde nada.')
    await expect(verdict).toBeFocused()
    await expect(prize.getByText('Mire las señales marcadas con un número.')).toHaveAttribute('aria-live', 'polite')

    // Las 4 señales están marcadas en el texto y listadas abajo, con su número.
    await expect(prize.locator('mark.signal')).toHaveCount(4)
    const signals = prize.getByRole('list').getByRole('listitem')
    await expect(signals).toHaveCount(4)
    await expect(signals.nth(1)).toContainText('Señal 2')
    await expect(signals.nth(1)).toContainText('Pide datos')
    await expect(prize).toContainText('En resumen:')
    await expect(prize).toContainText('Qué hacer:')

    // El botón de confianza abre WhatsApp con el texto ya escrito y sin ningún número.
    const trust = prize.getByRole('link', { name: /Preguntarle a alguien de confianza/ })
    const href = (await trust.getAttribute('href')) ?? ''
    expect(href.startsWith('https://wa.me/?text=')).toBe(true)
    expect(decodeURIComponent(href)).toContain('Hola, estaba comprando en internet y me apareció esto:')

    // Cada explicación cita su fuente.
    await expect(prize.getByRole('link', { name: /Correos de Chile/ })).toHaveAttribute(
      'href',
      'https://www.correos.cl/estafas',
    )

    await prize.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(prize).toBeHidden()

    // Después de la explicación, la barra vuelve a la tienda de práctica y el guía sigue.
    await expect(page.locator('#root').getByRole('group', { name: 'Barra de dirección simulada' })).toContainText(
      'tiendaescuela.cl',
    )
    await expect(page.locator('[data-guide="target-product"]')).toContainText('Toque aquí')
    await page.getByRole('button', { name: /Hervidor eléctrico/ }).click()
    await page.getByRole('button', { name: 'Agregar al carro' }).click()

    // Aviso 2: un descuento real, dentro de la misma tienda.
    const discount = page.getByRole('dialog', { name: 'Oferta de la semana en Tienda Escuela' })
    await discount.getByRole('button', { name: /Esto es sospechoso/ }).click()
    await expect(
      discount.getByText('Este aviso era real. Desconfiar no es malo. Mire las señales que lo hacen confiable.'),
    ).toBeFocused()
    await expect(discount.getByRole('heading', { level: 3, name: 'Señales de confianza' })).toBeVisible()
    await discount.getByRole('button', { name: 'Continuar', exact: true }).click()

    // Salir de una repetición no guarda nada.
    await page.getByRole('button', { name: 'Salir de esta compra' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Sí, salir' }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere hacer?' })).toBeVisible()
    expect(await savedRecordCount(page)).toBe(0)
    expect(new URL(page.url()).search).toBe('')
  })

  test('quitar el producto del carro deja el foco en el título', async ({ page }) => {
    await acceptConsent(page)
    await page.goto('/?compra=1')
    await page.getByRole('button', { name: 'Empezar esta compra' }).click()
    await page.getByRole('button', { name: 'Música y sonido' }).click()
    // En la compra 1 aparece una oferta al llegar a los resultados: primero hay que responderla.
    await page.getByRole('dialog').getByRole('button', { name: /No estoy seguro/ }).click()
    await page.getByRole('button', { name: /Radio portátil/ }).click()
    await page.getByRole('button', { name: 'Agregar al carro' }).click()

    await page.getByRole('button', { name: /Quitar/ }).click()
    await expect(page.getByText('Su carro está vacío.')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: 'Su carro' })).toBeFocused()
  })
})

test.describe('modo llamada', () => {
  test('si alguna respuesta es sí, recomienda cortar y llamar al número oficial', async ({ page }) => {
    await acceptConsent(page)
    await page.getByRole('button', { name: /Me están llamando ahora/ }).click()

    // No es práctica: no lleva la franja de la tienda de práctica.
    await expect(page.getByText('Tienda de práctica: nada aquí es real')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: '¿Le pidieron un código o una clave?' })).toBeFocused()
    await page.getByRole('button', { name: 'No', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Le pidieron transferir dinero?' })).toBeFocused()
    await page.getByRole('button', { name: 'Sí', exact: true }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'Corte y llame usted al número oficial' })).toBeFocused()
  })

  test('si todas las respuestas son no, igual recomienda cortar y llamar', async ({ page }) => {
    await acceptConsent(page)
    await page.getByRole('button', { name: /Me están llamando ahora/ }).click()

    for (const question of [
      '¿Le pidieron un código o una clave?',
      '¿Le pidieron transferir dinero?',
      '¿Lo están apurando?',
    ]) {
      await expect(page.getByRole('heading', { level: 1, name: question })).toBeVisible()
      await page.getByRole('button', { name: 'No', exact: true }).click()
    }

    await expect(
      page.getByRole('heading', { level: 1, name: 'Igual, ante la duda, corte y llame usted al número oficial' }),
    ).toBeVisible()
    // La app nunca dice que una llamada es segura.
    await expect(page.getByRole('main')).not.toContainText(/es segur[oa]/i)

    await page.getByRole('button', { name: 'Volver al menú' }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Qué quiere hacer?' })).toBeVisible()
  })
})
