const { test, expect } = require('@playwright/test');

test.describe('Public pages', () => {
  test('home page loads with the shop name and navigation', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Security Gear');
    await expect(page.locator('header.navbar').getByRole('link', { name: 'SecureShop' })).toBeVisible();
    await expect(page.locator('header.navbar').getByRole('link', { name: 'Sign In' })).toBeVisible();
  });

  test('product catalog lists products with prices', async ({ page }) => {
    await page.goto('/products');

    await expect(page.getByRole('heading', { name: 'All Products' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Hardware Security Key USB-C' })).toBeVisible();
    await expect(page.locator('.price-tag').first()).toHaveText(/^\$\d+\.\d{2}$/);
  });

  test('product detail page opens from the catalog', async ({ page }) => {
    await page.goto('/products');
    await page.getByRole('link', { name: 'Hardware Security Key USB-C' }).click();

    await expect(page).toHaveURL(/\/products\/11111111-1111-4111-8111-111111111101$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hardware Security Key USB-C');
  });

  test('unknown routes show a safe 404 page', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');

    await expect(page.getByRole('heading', { name: /404/ })).toBeVisible();
  });
});
