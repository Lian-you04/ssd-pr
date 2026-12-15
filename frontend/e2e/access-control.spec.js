const { test, expect } = require('@playwright/test');
const { signIn } = require('./helpers');

test.describe('Access control (route guards)', () => {
  for (const path of ['/cart', '/checkout', '/orders', '/profile', '/admin']) {
    test(`guest visiting ${path} is redirected to login`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
    });
  }

  test('guest adding to cart is sent to login with a message', async ({ page }) => {
    await page.goto('/products');
    await page.getByRole('button', { name: 'Add to Cart' }).first().click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Please sign in to add items to your cart.')).toBeVisible();
  });

  test('customer cannot open the admin dashboard', async ({ page }) => {
    await signIn(page, 'customer@secureshop.local');

    await expect(page.locator('header.navbar').getByRole('link', { name: 'Admin Dashboard' })).toHaveCount(0);
    await page.evaluate(() => {
      window.history.pushState({}, '', '/admin');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toHaveCount(0);
  });

  test('admin can open the admin dashboard', async ({ page }) => {
    await signIn(page, 'admin@secureshop.local');
    await page.locator('header.navbar').getByRole('link', { name: 'Admin Dashboard' }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
  });

  test('sign out removes access to protected pages', async ({ page }) => {
    await signIn(page, 'customer@secureshop.local');
    await page.getByRole('button', { name: 'Sign Out' }).click();

    await expect(page.locator('header.navbar').getByRole('link', { name: 'Sign In' })).toBeVisible();
    await expect(page.locator('header.navbar').getByRole('link', { name: /Cart/ })).toHaveCount(0);
  });
});
