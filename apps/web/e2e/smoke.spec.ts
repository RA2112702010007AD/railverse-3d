import { expect, test } from '@playwright/test';

test('loads RAILVERSE 3D landing canvas and search route', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('RAILVERSE 3D')).toBeVisible();
  await page.getByRole('link', { name: 'Search' }).click();
  await expect(page.getByText('Search Indian Railway Routes')).toBeVisible();
});
