import { test, expect } from './support/fixtures';
import type { Page } from '@playwright/test';

const resultCount = (page: Page) =>
  page.getByText('drivers found').locator('..').locator('span.font-medium');

test.describe('Drivers', () => {
  // Mock API layer randomly fails ~2% of requests and react-query has retry disabled.
  test.describe.configure({ retries: 2 });

  test.beforeEach(async ({ authedPage: page }) => {
    await page.goto('/drivers');
    await expect(page.getByRole('heading', { name: 'Driver Management' })).toBeVisible();
  });

  test('lists drivers with result counter matching tiles', async ({ authedPage: page }) => {
    const detailsButtons = page.getByRole('button', { name: 'Details' });
    await expect(detailsButtons.first()).toBeVisible();

    const count = await detailsButtons.count();
    expect(count).toBeGreaterThan(0);
    await expect(resultCount(page)).toHaveText(String(count));
  });

  test('search by name narrows the list', async ({ authedPage: page }) => {
    await page.getByPlaceholder('Search drivers...').fill('Jan Kowalski');

    await expect(resultCount(page)).toHaveText('1');
    await expect(page.getByText('Jan Kowalski', { exact: true })).toBeVisible();
    await expect(page.getByText('Maria Nowak', { exact: true })).toHaveCount(0);
  });

  test('search by email works', async ({ authedPage: page }) => {
    await page.getByPlaceholder('Search drivers...').fill('maria.nowak@onet.pl');

    await expect(resultCount(page)).toHaveText('1');
    await expect(page.getByText('Maria Nowak', { exact: true })).toBeVisible();
  });

  test('shows empty state and clears filters', async ({ authedPage: page }) => {
    const initial = await resultCount(page).textContent();

    await page.getByPlaceholder('Search drivers...').fill('no-such-driver-xyz');
    await expect(page.getByRole('heading', { name: 'No drivers found' })).toBeVisible();
    await expect(resultCount(page)).toHaveText('0');

    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(page.getByPlaceholder('Search drivers...')).toHaveValue('');
    await expect(resultCount(page)).toHaveText(initial!);
    await expect(page.getByRole('button', { name: 'Clear' })).toHaveCount(0);
  });

  test('filters by contract type', async ({ authedPage: page }) => {
    const total = Number(await resultCount(page).textContent());

    await page.getByRole('combobox').filter({ hasText: 'All Contract Types' }).click();
    await page.getByRole('option', { name: 'Contractor' }).click();

    await expect(resultCount(page)).not.toHaveText(String(total));
    const filtered = Number(await resultCount(page).textContent());
    expect(filtered).toBeGreaterThan(0);
    expect(filtered).toBeLessThan(total);
    await expect(page.getByText('FULL TIME', { exact: true })).toHaveCount(0);
    await expect(page.getByText('CONTRACTOR', { exact: true })).toHaveCount(filtered);
  });

  test('filters by status', async ({ authedPage: page }) => {
    await page.getByRole('combobox').filter({ hasText: 'All Status' }).click();
    await page.getByRole('option', { name: 'Off Duty' }).click();

    const filtered = Number(await resultCount(page).textContent());
    expect(filtered).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Details' })).toHaveCount(filtered);
    await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible();
  });

  test('opens driver details', async ({ authedPage: page }) => {
    await page.getByPlaceholder('Search drivers...').fill('Jan Kowalski');
    await expect(resultCount(page)).toHaveText('1');

    await page.getByRole('button', { name: 'Details' }).click();

    await expect(page).toHaveURL(/\/drivers\/[^/]+\/details$/);
    await expect(page.getByRole('heading', { name: 'Driver Details' })).toBeVisible();
    await expect(page.getByText('Personal Information')).toBeVisible();
    await expect(page.getByText('jan.kowalski@gmail.com')).toBeVisible();
  });

  test('opens driver calendar', async ({ authedPage: page }) => {
    await page.getByRole('button', { name: 'Calendar' }).first().click();

    await expect(page).toHaveURL(/\/drivers\/[^/]+\/calendar$/);
  });

  test('opens driver routes in route planner', async ({ authedPage: page }) => {
    await page.getByRole('button', { name: 'Routes' }).first().click();

    await expect(page).toHaveURL(/\/routes\?context=driver-routes&entityId=.+/);
  });
});
