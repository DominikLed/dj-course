import { test, expect } from './support/fixtures';
import type { Page } from '@playwright/test';

// Mock data: src/model/vehicles/vehicles.mocks.ts.
const resultCount = (page: Page) =>
  page.getByText('vehicles found').locator('..').locator('span.font-medium');

const docsButtons = (page: Page) => page.getByRole('button', { name: 'Docs', exact: true });

const vehicleTile = (page: Page, plate: string) =>
  page
    .getByRole('heading', { name: plate, exact: true })
    .locator('xpath=ancestor::div[contains(@class,"shadow-lg")][1]');

const selectWith = (page: Page, optionText: string) =>
  page.locator('select', { has: page.locator('option', { hasText: optionText }) });

test.describe('Fleet management', () => {
  // Mock API layer randomly fails ~2% of requests and react-query has retry disabled.
  test.describe.configure({ retries: 2 });

  test.beforeEach(async ({ authedPage: page }) => {
    await page.goto('/vehicles');
    await expect(page.getByRole('heading', { name: 'Fleet Management' })).toBeVisible();
  });

  test('lists vehicles with result counter matching tiles', async ({ authedPage: page }) => {
    await expect(docsButtons(page).first()).toBeVisible();
    const count = await docsButtons(page).count();

    expect(count).toBeGreaterThan(0);
    await expect(resultCount(page)).toHaveText(String(count));
  });

  test('vehicle tile shows key details', async ({ authedPage: page }) => {
    const tile = vehicleTile(page, 'WA-LOG 2024');

    await expect(tile).toContainText('Mercedes-Benz Actros 1851');
    await expect(tile).toContainText('AVAILABLE');
    await expect(tile).toContainText('OWNED');
    await expect(tile.getByRole('link', { name: 'Jan Kowalski' })).toBeVisible();
  });

  test('search by plate number', async ({ authedPage: page }) => {
    await page.getByPlaceholder('Search vehicles...').fill('WA-LOG');

    await expect(resultCount(page)).toHaveText('1');
    await expect(page.getByRole('heading', { name: 'WA-LOG 2024' })).toBeVisible();
  });

  test('search by make', async ({ authedPage: page }) => {
    await page.getByPlaceholder('Search vehicles...').fill('Scania');

    await expect(page.getByRole('heading', { name: 'PO-VW 5678' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'WA-LOG 2024' })).toHaveCount(0);
  });

  test('filter by status', async ({ authedPage: page }) => {
    await selectWith(page, 'All Statuses').selectOption('maintenance');

    await expect(page.getByRole('heading', { name: 'PO-VW 5678' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'WA-LOG 2024' })).toHaveCount(0);
    await expect(resultCount(page)).toHaveText(String(await docsButtons(page).count()));
  });

  test('filter by type', async ({ authedPage: page }) => {
    await selectWith(page, 'All Types').selectOption('tir');

    await expect(page.getByRole('heading', { name: 'GD-EX 1234' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'WA-LOG 2024' })).toHaveCount(0);
  });

  test('filter by ownership', async ({ authedPage: page }) => {
    await selectWith(page, 'All Ownerships').selectOption('rented');

    await expect(resultCount(page)).toHaveText('1');
    await expect(page.getByRole('heading', { name: 'Gdynia-14' })).toBeVisible();
  });

  test('empty state and clearing filters', async ({ authedPage: page }) => {
    const total = await resultCount(page).textContent();
    await page.getByPlaceholder('Search vehicles...').fill('zzz-no-such-vehicle');

    await expect(page.getByRole('heading', { name: 'No vehicles found' })).toBeVisible();

    await page.getByTitle('Clear all filters').click();
    await expect(resultCount(page)).toHaveText(total!);
  });

  test('switches between grid and table view', async ({ authedPage: page }) => {
    const total = Number(await resultCount(page).textContent());

    await page.locator('button:has(svg.lucide-list)').click();
    await expect(page.getByText('Vehicle Details')).toBeVisible();
    await expect(page.locator('table tbody tr')).toHaveCount(total);
    await expect(docsButtons(page)).toHaveCount(0);

    await page.locator('button:has(svg.lucide-layout-grid)').click();
    await expect(page.locator('table')).toHaveCount(0);
    await expect(docsButtons(page)).toHaveCount(total);
  });

  test('Maintenance opens vehicle maintenance page', async ({ authedPage: page }) => {
    await vehicleTile(page, 'WA-LOG 2024').getByRole('button', { name: 'Maintenance' }).click();

    await expect(page).toHaveURL(/\/maintenance\/vehicle-001$/);
    await expect(
      page.getByRole('heading', { name: 'Vehicle Maintenance - WA-LOG 2024' }),
    ).toBeVisible();
  });

  test('Docs opens documents filtered by vehicle', async ({ authedPage: page }) => {
    await vehicleTile(page, 'WA-LOG 2024').getByRole('button', { name: 'Docs' }).click();

    await expect(page).toHaveURL(/\/documents\?entityType=vehicle&entityId=vehicle-001$/);
    await expect(
      page.getByRole('heading', { name: 'Documents - Mercedes-Benz Actros 1851 (WA-LOG 2024)' }),
    ).toBeVisible();
    await expect(page.getByText('documents found').locator('..')).toContainText('3');
    await expect(page.getByRole('heading', { name: 'Dowód Rejestracyjny Mercedes Actros' })).toBeVisible();
  });

  test('Routes opens route planner for vehicle', async ({ authedPage: page }) => {
    await vehicleTile(page, 'WA-LOG 2024').getByRole('button', { name: 'Routes' }).click();

    await expect(page).toHaveURL(/\/routes\?context=vehicle-routes&entityId=vehicle-001$/);
  });

  test('driver link opens driver details', async ({ authedPage: page }) => {
    await vehicleTile(page, 'WA-LOG 2024').getByRole('link', { name: 'Jan Kowalski' }).click();

    await expect(page).toHaveURL(/\/drivers\/[^/]+\/details$/);
  });
});
