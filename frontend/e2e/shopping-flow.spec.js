const { test, expect } = require('@playwright/test');
const { signIn, openFromNavbar } = require('./helpers');

test.describe('Customer shopping flow', () => {
  test('customer adds a product, checks out and sees the order', async ({ page }) => {
    await signIn(page, 'customer@secureshop.local');

    const card = page.locator('article').filter({ hasText: 'Hardware Security Key USB-C' });
    await card.getByRole('button', { name: 'Add to Cart' }).click();
    await expect(page.locator('header.navbar').getByRole('link', { name: 'Cart (1)' })).toBeVisible();

    await openFromNavbar(page, 'Cart (1)');
    await expect(page.getByRole('heading', { name: 'Shopping Cart' })).toBeVisible();
    await expect(page.getByText('Hardware Security Key USB-C').first()).toBeVisible();

    await page.getByRole('link', { name: /checkout/i }).click();
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();

    await page.getByLabel('Full Shipping Address').fill('short');
    await page.getByRole('button', { name: 'Place Order' }).click();
    await expect(page.getByText('Shipping address must be between 10 and 500 characters.')).toBeVisible();

    await page.getByLabel('Full Shipping Address').fill('Kraszewskiego 19, 85-240 Bydgoszcz, Poland');
    await page.getByRole('button', { name: 'Place Order' }).click();

    await expect(page).toHaveURL(/\/orders$/);
    await expect(page.getByRole('heading', { name: 'My Orders' })).toBeVisible();
    await expect(page.locator('header.navbar').getByRole('link', { name: 'Cart (0)' })).toBeVisible();
  });
});
