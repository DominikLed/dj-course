import { test, expect } from './support/fixtures';
import type { Page } from '@playwright/test';

// Mock data: src/model/documents/documents.mocks.ts (10 documents).
const TOTAL_DOCUMENTS = 10;

const resultCount = (page: Page) =>
  page.getByText('documents found').locator('..').locator('span.font-medium');

const documentTile = (page: Page, name: string) =>
  page
    .getByRole('heading', { name, exact: true })
    .locator('xpath=ancestor::div[contains(@class,"shadow-lg")][1]');

const entityTypeSelect = (page: Page) =>
  page.locator('select', { has: page.locator('option', { hasText: 'All Entity Types' }) });

const documentTypeSelect = (page: Page) =>
  page.locator('select', { has: page.locator('option', { hasText: 'All Document Types' }) });

test.describe('Documents', () => {
  // Mock API layer randomly fails ~2% of requests and react-query has retry disabled.
  test.describe.configure({ retries: 2 });

  test.describe('list and filters', () => {
    test.beforeEach(async ({ authedPage: page }) => {
      await page.goto('/documents');
      await expect(page.getByRole('heading', { name: 'Document Management' })).toBeVisible();
    });

    test('shows all documents with matching counter', async ({ authedPage: page }) => {
      await expect(resultCount(page)).toHaveText(String(TOTAL_DOCUMENTS));
      await expect(page.getByRole('button', { name: 'Edit' })).toHaveCount(TOTAL_DOCUMENTS);
    });

    test('shows expiry warnings', async ({ authedPage: page }) => {
      await expect(page.getByRole('heading', { name: 'Expired Documents' })).toBeVisible();
    });

    test('search by name or entity', async ({ authedPage: page }) => {
      await page.getByPlaceholder('Search documents...').fill('BMW');

      await expect(resultCount(page)).toHaveText('1');
      await expect(page.getByRole('heading', { name: 'Umowa Ramowa z BMW' })).toBeVisible();
    });

    test('search by document number', async ({ authedPage: page }) => {
      await page.getByPlaceholder('Search documents...').fill('UB-001-2024');

      await expect(resultCount(page)).toHaveText('1');
      await expect(
        page.getByRole('heading', { name: 'Polisa Ubezpieczeniowa Mercedes Actros' }),
      ).toBeVisible();
    });

    test('filter by entity type updates title and results', async ({ authedPage: page }) => {
      await entityTypeSelect(page).selectOption('vehicle');

      await expect(page.getByRole('heading', { name: 'Vehicle Documents' })).toBeVisible();
      await expect(resultCount(page)).toHaveText('3');
    });

    test('filter by document type', async ({ authedPage: page }) => {
      await documentTypeSelect(page).selectOption('contract');

      await expect(resultCount(page)).toHaveText('4');
      await expect(page.getByRole('heading', { name: 'Umowa Leasingu Volvo' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Licencja Transportowa' })).toHaveCount(0);
    });

    test('empty state and clearing filters', async ({ authedPage: page }) => {
      await page.getByPlaceholder('Search documents...').fill('zzz-no-such-document');

      await expect(page.getByRole('heading', { name: 'No documents found' })).toBeVisible();
      await expect(resultCount(page)).toHaveText('0');

      await page.getByTitle('Clear all filters').click();
      await expect(resultCount(page)).toHaveText(String(TOTAL_DOCUMENTS));
      await expect(page.getByPlaceholder('Search documents...')).toHaveValue('');
    });

    test('adds a new document', async ({ authedPage: page }) => {
      await page.getByRole('button', { name: 'Add Document' }).click();
      await expect(page.getByRole('heading', { name: 'Add New Document' })).toBeVisible();

      const save = page.getByRole('button', { name: 'Save Document' });
      await expect(save).toBeDisabled();

      const form = page.locator('form');
      await page.getByPlaceholder('Enter document name').fill('E2E Umowa testowa');
      await form.locator('select', { has: page.locator('option[value="company"]') }).selectOption('customer');
      await form
        .locator('select', { has: page.locator('option', { hasText: 'Select Customer' }) })
        .selectOption({ label: 'Fabryka BMW' });
      await form.locator('input[type="date"]').first().fill('2026-01-15');
      await page.getByPlaceholder('Enter document number').fill('E2E-123');

      await expect(save).toBeEnabled();
      await save.click();

      await expect(page.getByRole('heading', { name: 'Add New Document' })).toBeHidden();
      await expect(resultCount(page)).toHaveText(String(TOTAL_DOCUMENTS + 1));

      const tile = documentTile(page, 'E2E Umowa testowa');
      await expect(tile).toBeVisible();
      await expect(tile).toContainText('Customer: Fabryka BMW');
      await expect(tile).toContainText('E2E-123');
    });

    test('add form lists vehicles to attach a document to', async ({ authedPage: page }) => {
      await page.getByRole('button', { name: 'Add Document' }).click();

      const vehicleSelect = page
        .locator('form')
        .locator('select', { has: page.locator('option', { hasText: 'Select Vehicle' }) });
      await expect(
        vehicleSelect.locator('option', { hasText: 'Mercedes-Benz Actros 1851 (WA-LOG 2024)' }),
      ).toHaveCount(1);
    });

    test('cancel closes the add form without changes', async ({ authedPage: page }) => {
      await page.getByRole('button', { name: 'Add Document' }).click();
      await page.getByPlaceholder('Enter document name').fill('Should not be saved');
      await page.getByRole('button', { name: 'Cancel' }).click();

      await expect(page.getByRole('heading', { name: 'Add New Document' })).toBeHidden();
      await expect(resultCount(page)).toHaveText(String(TOTAL_DOCUMENTS));
    });

    test('renames a document inline', async ({ authedPage: page }) => {
      const tile = documentTile(page, 'Licencja Transportowa');
      await tile.getByRole('button', { name: 'Edit' }).click();

      const input = page.locator('input[type="text"]:focus');
      await expect(input).toHaveValue('Licencja Transportowa');
      await input.fill('Licencja Transportowa 2028');
      await page.getByRole('button', { name: 'Save', exact: true }).click();

      await expect(page.getByRole('heading', { name: 'Licencja Transportowa 2028' })).toBeVisible();
    });

    test('Escape cancels inline rename', async ({ authedPage: page }) => {
      const tile = documentTile(page, 'Licencja Transportowa');
      await tile.getByRole('button', { name: 'Edit' }).click();

      const input = page.locator('input[type="text"]:focus');
      await input.fill('Changed name');
      await input.press('Escape');

      await expect(page.getByRole('heading', { name: 'Licencja Transportowa', exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Changed name' })).toHaveCount(0);
    });
  });

  test('deep link filters documents by entity', async ({ authedPage: page }) => {
    await page.goto('/documents?entityType=vehicle&entityId=vehicle-001');

    await expect(resultCount(page)).toHaveText('3');
    await expect(page.getByRole('heading', { name: 'Dowód Rejestracyjny Mercedes Actros' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Umowa Ramowa z BMW' })).toHaveCount(0);
  });

  test('deep link shows entity name in title', async ({ authedPage: page }) => {
    await page.goto('/documents?entityType=vehicle&entityId=vehicle-001');

    await expect(
      page.getByRole('heading', { name: 'Documents - Mercedes-Benz Actros 1851 (WA-LOG 2024)' }),
    ).toBeVisible();
  });
});
