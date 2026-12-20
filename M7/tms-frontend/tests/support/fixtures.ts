import { test as base, expect, Page } from '@playwright/test';

export const TEST_USER = {
  id: '1',
  name: 'Tomasz Kowalski',
  email: 'e2e.tester@deliveroo.pl',
  company: 'Deliveroo S.A.',
};

const STORAGE_KEY = 'deliveroo_user';

/** Logs in through the real login form. */
export async function loginViaForm(page: Page, email = TEST_USER.email, password = 'secret123') {
  await page.goto('/login');
  await page.getByPlaceholder('Email address').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

type Fixtures = {
  /** Page with an already authenticated session (seeded in localStorage, no UI login). */
  authedPage: Page;
};

export const test = base.extend<Fixtures>({
  authedPage: async ({ page }, use) => {
    await page.addInitScript(
      ([key, user]) => {
        if (!window.localStorage.getItem(key)) {
          window.localStorage.setItem(key, user);
        }
      },
      [STORAGE_KEY, JSON.stringify(TEST_USER)] as const,
    );
    await use(page);
  },
});

export { expect };
