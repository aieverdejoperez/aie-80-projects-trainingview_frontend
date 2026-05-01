import { expect, test } from '@playwright/test';

// E2E · PAGE-R013-Seasons
// Flujo CRUD jerárquico macro → meso → micro → sesión.
// Limpia localStorage al inicio de cada test para garantizar arranque vacío.

test.describe('R013 · Creador de plannings anuales', () => {
  test.beforeEach(async ({ page }) => {
    // Limpieza one-shot del storage: navegar primero (origen ya disponible),
    // limpiar, recargar. Evita que la limpieza vuelva a aplicarse en reloads
    // posteriores del propio test (caso renombrar + reload).
    await page.goto('/planning/temporadas');
    await page.evaluate(() => {
      try {
        window.localStorage.removeItem('tv:planning:v1');
      } catch {
        /* noop */
      }
    });
    await page.reload();
  });

  test('renderiza la pieza con los 4 controles superiores y el editor vacío', async ({
    page,
  }) => {
    await expect(
      page.getByRole('main').getByText('Editor de periodización'),
    ).toBeVisible();

    // Top controls — 4 selects + botón crear
    await expect(page.getByLabel('Crear nuevo macrociclo')).toBeVisible();
    await expect(page.getByLabel('Seleccionar planning')).toBeVisible();
    await expect(page.getByLabel('Tipo de planning')).toBeVisible();
    await expect(page.getByLabel('Deporte')).toBeVisible();
    await expect(
      page.getByLabel('Rango de fechas de la temporada'),
    ).toBeVisible();

    // Empty state pedagógico en columna macros
    await expect(
      page.getByText('Empieza creando tu primer macrociclo'),
    ).toBeVisible();
  });

  test('crea un macrociclo desde el botón principal y aparece en columna + roadmap', async ({
    page,
  }) => {
    await page.getByLabel('Crear nuevo macrociclo').click();

    await expect(
      page.getByRole('button', { name: /Macrociclo 1/ }).first(),
    ).toBeVisible();

    // Counter actualizado
    await expect(page.getByText(/1\s*macro\s*·\s*0\s*meso/)).toBeVisible();

    // Roadmap muestra el macro
    await expect(page.getByText('Línea temporal de la temporada')).toBeVisible();
  });

  test('flujo completo: macro → meso → micro → sesión, con counters consistentes', async ({
    page,
  }) => {
    // 1. Crear macro
    await page.getByLabel('Crear nuevo macrociclo').click();

    // 2. Crear meso (botón "+ Meso" del header de columna)
    await page.getByRole('button', { name: /^\+?\s*Meso$/ }).click();

    // 3. Crear micro
    await page.getByRole('button', { name: /^\+?\s*Micro$/ }).click();

    // Counter: 1 macro · 1 meso · 1 micro
    await expect(
      page.getByText(/1\s*macro\s*·\s*1\s*meso\s*·\s*1\s*micro/),
    ).toBeVisible();

    // 4. Click en el micro creado → abre el day board
    await page.getByRole('button', { name: /Microciclo 1/ }).first().click();

    // El board scopeado por su header (evita colisión con texto "7 días"
    // del dashboard de notificaciones)
    const board = page.locator('section').filter({
      has: page.getByRole('button', { name: 'Cerrar tablero' }),
    });
    await expect(board.getByText(/\d+\s*días/)).toBeVisible();

    // 5. Crear una sesión en el primer día
    await board.getByRole('button', { name: /Añadir sesión al/ }).first().click();

    // La sesión aparece con valor por defecto "Sesión 1"
    await expect(
      board.getByRole('textbox', { name: 'Nombre de la sesión' }).first(),
    ).toHaveValue('Sesión 1');
  });

  test('renombra el planning desde el input principal', async ({ page }) => {
    const nameInput = page.getByLabel('Nombre del planning');
    await nameInput.fill('Plan test E2E');
    await nameInput.blur();

    // Esperar a que zustand-persist haya hecho flush al localStorage
    await expect.poll(() =>
      page.evaluate(() => {
        const raw = window.localStorage.getItem('tv:planning:v1');
        if (!raw) return null;
        try {
          return JSON.parse(raw)?.state?.active?.name as string | null;
        } catch {
          return null;
        }
      }),
    ).toBe('Plan test E2E');

    // Reload preserva el cambio (persistencia localStorage)
    await page.reload();
    await expect(page.getByLabel('Nombre del planning')).toHaveValue(
      'Plan test E2E',
    );
  });

  test('elimina un macrociclo y limpia la cascada', async ({ page }) => {
    await page.getByLabel('Crear nuevo macrociclo').click();
    await page.getByRole('button', { name: /^\+?\s*Meso$/ }).click();

    // Confirm dialog → aceptar
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByLabel('Eliminar').first().click();

    await expect(
      page.getByText('Empieza creando tu primer macrociclo'),
    ).toBeVisible();
  });

  test('cumple a11y básico: focus visible en botones primarios', async ({
    page,
  }) => {
    const createBtn = page.getByLabel('Crear nuevo macrociclo');
    await createBtn.focus();

    const outline = await createBtn.evaluate(
      (el) => getComputedStyle(el).outlineStyle,
    );
    expect(outline).not.toBe('none');
  });
});
