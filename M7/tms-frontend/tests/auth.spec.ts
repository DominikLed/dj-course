import { test, expect, loginViaForm, TEST_USER } from './support/fixtures';

test.describe('Authentication', () => {
  test('redirects unauthenticated user from protected route to login', async ({ page }) => {
    await page.goto('/drivers');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Transportation Management System')).toBeVisible();
  });

  test('root path redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/login$/);
  });

  test('does not submit login form with empty fields', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/login$/);
    const emailValid = await page
      .getByPlaceholder('Email address')
      .evaluate((el: HTMLInputElement) => el.validity.valid);
    expect(emailValid).toBe(false);
  });

  test('logs in with any credentials and lands on dashboard', async ({ page }) => {
    await loginViaForm(page);

    await expect(page.getByText('Welcome back!', { exact: true })).toBeVisible();
    await expect(page.getByText('Recent Orders')).toBeVisible();
    await expect(page.getByText(TEST_USER.name).first()).toBeVisible();
  });

  test('shows "Signing in..." state while login is in progress', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Email address').fill(TEST_USER.email);
    await page.getByPlaceholder('Password').fill('secret');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page.getByRole('button', { name: 'Signing in...' })).toBeDisabled();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('keeps session after page reload', async ({ page }) => {
    await loginViaForm(page);
    await page.reload();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('Recent Orders')).toBeVisible();
  });

  test('logout clears session and blocks protected routes', async ({ page }) => {
    await loginViaForm(page);
    await page.getByRole('button', { name: 'Logout' }).click();

    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('deliveroo_user'))).toBeNull();

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });
});
