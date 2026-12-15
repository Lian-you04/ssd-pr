const { expect } = require('@playwright/test');

async function signIn(page, email, password = 'Demo!Pass123') {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/products$/);
}

async function openFromNavbar(page, name) {
  await page.locator('header.navbar').getByRole('link', { name }).click();
}

module.exports = { signIn, openFromNavbar };
