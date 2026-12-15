const { test, expect } = require('@playwright/test');

test.describe('Input handling and XSS protection', () => {
  test('login form rejects empty credentials on the client', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page.getByText('Please enter both email and password.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('password field is masked by default', async ({ page }) => {
    await page.goto('/login');

    await expect(page.locator('#login-password')).toHaveAttribute('type', 'password');
  });

  test('registration rejects mismatched passwords', async ({ page }) => {
    await page.goto('/register');
    await page.locator('#register-name').fill('Test User');
    await page.locator('#register-email').fill('test.user@example.com');
    await page.locator('#register-password').fill('Strong!Pass123');
    await page.locator('#register-confirm').fill('Different!Pass123');
    await page.locator('#register-terms').check();
    await page.getByRole('button', { name: /create account|sign up|register/i }).click();

    await expect(page.getByText('Passwords do not match.')).toBeVisible();
  });

  test('a script in the user name is shown as text and never executed', async ({ page }) => {
    const payload = '<img src=x onerror="window.__xss=1">';
    let dialogOpened = false;
    page.on('dialog', async (dialog) => {
      dialogOpened = true;
      await dialog.dismiss();
    });

    await page.goto('/register');
    await page.locator('#register-name').fill(payload);
    await page.locator('#register-email').fill('xss.tester@example.com');
    await page.locator('#register-password').fill('Strong!Pass123');
    await page.locator('#register-confirm').fill('Strong!Pass123');
    await page.locator('#register-terms').check();
    await page.getByRole('button', { name: /create account|sign up|register/i }).click();

    await expect(page).toHaveURL(/\/products$/);
    await expect(page.locator('header.navbar')).toContainText(payload);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    expect(await page.locator('header.navbar img[src="x"]').count()).toBe(0);
    expect(dialogOpened).toBe(false);
  });
});
