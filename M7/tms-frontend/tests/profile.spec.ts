import { test, expect, TEST_USER } from './support/fixtures';

test.describe('Profile', () => {
  test('shows current user data in account form', async ({ authedPage: page }) => {
    await page.goto('/profile');

    await expect(page.getByLabel('Full Name')).toHaveValue(TEST_USER.name);
    await expect(page.getByLabel('Email Address')).toHaveValue(TEST_USER.email);
    await expect(page.getByLabel('Company Name')).toHaveValue(TEST_USER.company);
  });

  test('profile reflects email used at login', async ({ page }) => {
    const email = 'someone.else@example.com';
    await page.goto('/login');
    await page.getByPlaceholder('Email address').fill(email);
    await page.getByPlaceholder('Password').fill('pw');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole('button', { name: 'Profile' }).click();
    await expect(page.getByLabel('Email Address')).toHaveValue(email);
  });
});
