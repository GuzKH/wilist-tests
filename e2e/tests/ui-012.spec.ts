import { test, expect } from './fixtures';
import * as allure from 'allure-js-commons';

test.describe('wilist UI', () => {
  test('UI-012 — Item counter in the list', { tag: '@smoke' }, async ({ page }) => {
    // Priority: high
    await allure.severity(allure.Severity.CRITICAL);

    const form = page.locator('form');
    const nameInput = form.getByRole('textbox', { name: 'Name' });
    const addButton = form.getByRole('button', { name: 'Add item' });
    const items = page.locator('li');
    // The counter is rendered as "<N> items" next to the "Your list" heading.
    const counter = page.getByText(/^\d+ items?$/);

    // Helper: parse the number out of the counter text.
    const readCounter = async () => {
      const text = (await counter.textContent()) ?? '';
      return parseInt(text, 10);
    };

    const firstName = `ui-012-a-${Date.now()}`;
    const secondName = `ui-012-b-${Date.now()}`;

    // 1. Capture the current counter value (the store is shared, so no absolute counts).
    const initial = await readCounter();
    await expect(items).toHaveCount(initial);

    // 2. Add an item: the counter increases by 1 and matches the row count.
    await nameInput.fill(firstName);
    await addButton.click();
    await expect(items.filter({ hasText: firstName })).toHaveCount(1);
    await expect.poll(readCounter).toBe(initial + 1);
    await expect(items).toHaveCount(initial + 1);

    // 3. Add a second item: the counter increases by 1 again.
    await nameInput.fill(secondName);
    await addButton.click();
    await expect(items.filter({ hasText: secondName })).toHaveCount(1);
    await expect.poll(readCounter).toBe(initial + 2);
    await expect(items).toHaveCount(initial + 2);

    // All states are counted: set the first item to purchased and the second to archived
    // via each row's own State dropdown (found by name, not by position).
    await items.filter({ hasText: firstName }).getByRole('combobox', { name: 'State' }).selectOption('purchased');
    await expect(items.filter({ hasText: firstName }).getByRole('combobox', { name: 'State' })).toHaveValue('purchased');
    await items.filter({ hasText: secondName }).getByRole('combobox', { name: 'State' }).selectOption('archived');
    await expect(items.filter({ hasText: secondName }).getByRole('combobox', { name: 'State' })).toHaveValue('archived');

    // State changes must not alter the counter or the number of rows.
    await expect.poll(readCounter).toBe(initial + 2);
    await expect(items).toHaveCount(initial + 2);

    // 4. Remove one item with Remove: the counter decreases by 1.
    await items.filter({ hasText: firstName }).getByRole('button', { name: `Delete ${firstName}` }).click();
    await expect(items.filter({ hasText: firstName })).toHaveCount(0);
    await expect.poll(readCounter).toBe(initial + 1);
    await expect(items).toHaveCount(initial + 1);
  });
});
