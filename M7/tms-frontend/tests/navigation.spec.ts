import { test, expect } from './support/fixtures';

const sidebarPages = [
  { link: 'Transportation Orders', url: /\/orders$/, heading: 'Transportation Orders' },
  { link: 'Route Planner', url: /\/routes$/, heading: 'Route Planning' },
  { link: 'Drivers', url: /\/drivers$/, heading: 'Driver Management' },
  { link: 'Fleet', url: /\/vehicles$/, heading: 'Fleet Management' },
  { link: 'Maintenance', url: /\/maintenance$/, heading: 'All Vehicle Maintenance' },
  { link: 'Payments', url: /\/payments$/, heading: 'Payments' },
  { link: 'Expenses', url: /\/expenses$/, heading: 'Expenses' },
  { link: 'Urgent', url: /\/urgent$/, heading: 'Urgent Items' },
  { link: 'Transit Incidents', url: /\/incidents$/, heading: 'Incidents' },
  { link: 'Customer Claims', url: /\/claims$/, heading: 'Claims' },
];

test.describe('Sidebar navigation', () => {
  // Mock API layer randomly fails ~2% of requests and react-query has retry disabled.
  test.describe.configure({ retries: 2 });

  test.beforeEach(async ({ authedPage }) => {
    await authedPage.goto('/dashboard');
    await expect(authedPage.getByText('Recent Orders')).toBeVisible();
  });

  for (const { link, url, heading } of sidebarPages) {
    test(`navigates to "${link}"`, async ({ authedPage: page }) => {
      await page.getByRole('link', { name: link, exact: false }).first().click();

      await expect(page).toHaveURL(url);
      await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible();
    });
  }

  test('Dashboard link returns to dashboard', async ({ authedPage: page }) => {
    await page.getByRole('link', { name: 'Payments' }).click();
    await expect(page).toHaveURL(/\/payments$/);

    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('Recent Orders')).toBeVisible();
  });

  test('Profile button opens profile page', async ({ authedPage: page }) => {
    await page.getByRole('button', { name: 'Profile' }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible();
  });
});

test.describe('Dashboard quick actions', () => {
  test('"New Order" opens order form', async ({ authedPage: page }) => {
    await page.goto('/dashboard');
    await page.getByRole('heading', { name: 'New Order' }).click();

    await expect(page).toHaveURL(/\/orders\/new$/);
  });

  test('"Report Incident" opens incident form', async ({ authedPage: page }) => {
    await page.goto('/dashboard');
    await page.getByRole('heading', { name: 'Report Incident' }).click();

    await expect(page).toHaveURL(/\/incidents\/new$/);
  });
});

test.describe('Not found page', () => {
  test('shows 404 for unknown route', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');

    await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
    await expect(page.getByText('Oops! Page not found')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Return to Home' })).toHaveAttribute('href', '/');
  });
});
