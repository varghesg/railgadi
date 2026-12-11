import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/** A date a few days ahead, as yyyy-mm-dd. Calendar arithmetic in UTC avoids local time zone effects. */
function dateAhead(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  return date.toISOString().slice(0, 10);
}

const RESULT_URL = `/?from=NDLS&to=BCT&date=${dateAhead(3)}`;
const HEADING = /^Trains from New Delhi \(NDLS\) to Mumbai Central \(BCT\) on /;

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe('search trains between stations', () => {
  test('completes a search with the keyboard, filters the list and reloads from the URL', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('combobox', { name: 'From station' }).focus();

    await page.keyboard.type('new del');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('combobox', { name: 'From station' })).toHaveValue(
      'New Delhi (NDLS)',
    );

    // Tab moves to the clear/toggle controls of the combo box, then the swap button.
    await page.getByRole('combobox', { name: 'To station' }).focus();
    await page.keyboard.type('bct');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('combobox', { name: 'To station' })).toHaveValue(
      'Mumbai Central (BCT)',
    );

    await page.getByRole('button', { name: 'Search trains' }).focus();
    await page.keyboard.press('Enter');

    const heading = page.getByRole('heading', { level: 2, name: HEADING });
    await expect(heading).toBeFocused();
    const list = page.getByRole('list').filter({ has: page.getByText('Mumbai Rajdhani') });
    await expect(list.getByRole('listitem').first()).toBeVisible();
    const total = await list.getByRole('listitem').count();
    expect(total).toBeGreaterThan(1);
    await expect(page.getByText('12951 Mumbai Rajdhani')).toBeVisible();
    await expect(page.getByText('+1 day').first()).toBeVisible();

    // Filter by train type with the keyboard.
    const rajdhani = page.getByRole('checkbox', { name: 'Rajdhani' });
    await rajdhani.focus();
    await page.keyboard.press('Space');
    await expect(
      page.locator('p').filter({ hasText: new RegExp(`^\\d+ of ${total} trains shown$`) }),
    ).toBeVisible();
    await expect(page.getByText('12909 Mumbai Superfast')).toHaveCount(0);

    // The search is in the URL, so a reload shows the same search.
    await expect(page).toHaveURL(/from=NDLS&to=BCT&date=\d{4}-\d{2}-\d{2}/);
    await page.reload();
    await expect(page.getByRole('heading', { level: 2, name: HEADING })).toBeVisible();
    await expect(page.getByText('12951 Mumbai Rajdhani')).toBeVisible();
  });

  test('swaps the stations and keeps the date', async ({ page }) => {
    await page.goto(RESULT_URL);
    await expect(page.getByRole('heading', { level: 2, name: HEADING })).toBeVisible();
    const dateBefore = await page.getByLabel('Journey date').inputValue();

    await page.getByRole('button', { name: 'Swap From and To stations' }).click();

    await expect(page.getByRole('combobox', { name: 'From station' })).toHaveValue(
      'Mumbai Central (BCT)',
    );
    await expect(page.getByRole('combobox', { name: 'To station' })).toHaveValue(
      'New Delhi (NDLS)',
    );
    await expect(page.getByLabel('Journey date')).toHaveValue(dateBefore);
  });

  test('shows an error for invalid input and does not call the API', async ({ page }) => {
    let apiCalls = 0;
    await page.route('**/api/trains*', async (route) => {
      apiCalls += 1;
      await route.continue();
    });
    await page.goto('/');

    await page.getByRole('button', { name: 'Search trains' }).click();

    await expect(page.getByRole('group', { name: 'Check the search details' })).toBeFocused();
    await expect(
      page.getByRole('link', { name: 'From station: Select a station from the list' }),
    ).toBeVisible();
    expect(apiCalls).toBe(0);
  });

  test.describe('accessibility', () => {
    test('has no axe violations on the idle page', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAxeViolations(page);
    });

    test('has no axe violations with form errors', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Search trains' }).click();
      await expect(page.getByRole('group', { name: 'Check the search details' })).toBeVisible();
      await expectNoAxeViolations(page);
    });

    test('has no axe violations while loading', async ({ page }) => {
      await page.route('**/api/trains*', async () => {
        // Never answer, so the page stays in the loading state.
        await new Promise<void>(() => {});
      });
      await page.goto(RESULT_URL);
      await expect(page.getByRole('button', { name: 'Searching' })).toBeDisabled();
      await expectNoAxeViolations(page);
    });

    test('has no axe violations with results', async ({ page }) => {
      await page.goto(RESULT_URL);
      await expect(page.getByText('12951 Mumbai Rajdhani')).toBeVisible();
      await expectNoAxeViolations(page);
    });

    test('has no axe violations when the filters match no train', async ({ page }) => {
      await page.goto(RESULT_URL);
      await expect(page.getByText('12951 Mumbai Rajdhani')).toBeVisible();
      const panel = page.getByRole('region', { name: 'Filter trains' });
      await panel.getByText('Rajdhani', { exact: true }).click();
      await panel.getByText('Before 06:00', { exact: true }).click();
      await expect(
        page.getByRole('heading', { level: 3, name: 'No trains match the filters' }),
      ).toBeVisible();
      await expectNoAxeViolations(page);
    });

    test('has no axe violations in the error state', async ({ page }) => {
      await page.route('**/api/trains*', (route) =>
        route.fulfill({ status: 502, json: { error: { code: 'UPSTREAM_ERROR' } } }),
      );
      await page.goto(RESULT_URL);
      await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
      await expectNoAxeViolations(page);
    });

    test('has no axe violations in the empty state', async ({ page }) => {
      await page.route('**/api/trains*', (route) => route.fulfill({ json: { trains: [] } }));
      await page.goto(RESULT_URL);
      await expect(page.getByRole('heading', { level: 3, name: 'No trains found' })).toBeVisible();
      await expectNoAxeViolations(page);
    });
  });

  test.describe('small screens', () => {
    test('does not scroll sideways at 320 px wide', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(RESULT_URL);
      await expect(page.getByText('12951 Mumbai Rajdhani')).toBeVisible();
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflows).toBe(false);
      await expectNoAxeViolations(page);
    });
  });
});
