import { test, expect } from '@playwright/test'

test('Schüler entfernen: Pseudonym verschwindet, Anzahl sinkt, Pseudonym ist wieder frei', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('radio', { name: 'Teacher' }).click()
  await page.getByRole('radio', { name: 'Register' }).click()
  const code = (await page.locator('code').first().innerText()).trim()
  await page.getByLabel('Email').fill('teacher@school.test')
  await page.getByLabel('Password').fill('teacher-pass-1')
  await page.getByLabel('Invitation code').fill(code)
  await page.getByRole('button', { name: 'Register' }).click()
  await page.getByLabel('New class').fill('Economics S1')
  await page.getByRole('button', { name: 'Create class' }).click()
  const joinCode = (await page.getByTestId('join-code').innerText()).trim()
  await page.getByRole('button', { name: 'Log out' }).click()

  const join = async (password: string) => {
    await page.getByRole('radio', { name: 'Student' }).click()
    await page.getByRole('radio', { name: 'Join class' }).click()
    await page.getByLabel('Class code').fill(joinCode)
    await page.getByLabel('Pseudonym').fill('Bla')
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Join class' }).click()
    await expect(page.getByRole('heading', { name: 'Hello, Bla' })).toBeVisible()
    await page.getByRole('button', { name: 'Log out' }).click()
  }
  await join('first-pass-123')

  await page.getByRole('radio', { name: 'Teacher' }).click()
  await page.getByRole('radio', { name: 'Sign in' }).click()
  await page.getByLabel('Email').fill('teacher@school.test')
  await page.getByLabel('Password').fill('teacher-pass-1')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('1 students')).toBeVisible()
  await page.getByText('Students & passwords').click()
  page.once('dialog', d => d.accept())
  await page.getByRole('button', { name: 'Remove', exact: true }).click()
  await expect(page.getByText('0 students')).toBeVisible()
  await page.getByRole('button', { name: 'Log out' }).click()

  await join('second-pass-456')   // gleiches Pseudonym, neues Passwort
})
