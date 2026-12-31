import { expect } from '@playwright/test'

export async function login(page, context) {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')
  await context.route('**/auth/login', (route) => route.fulfill({ status: 201, json: { access_token: 'test.' + payload + '.fixture' } }))
  await page.goto('/')
  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password').fill('password123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByRole('button', { name: 'Keluar' })).toBeVisible()
}
