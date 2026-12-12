import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import App from './App';

beforeEach(() => localStorage.clear());

const items = () =>
  within(screen.getByRole('list', { name: 'Medicines' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent);

test('editing a medicine into a duplicate shows the message and saves nothing', async () => {
  const u = userEvent.setup();
  render(<App />);

  // Add a second "Vitamin D" at 07:00, then try to move it to 12:00,
  // where the original Vitamin D already is.
  await u.type(screen.getByLabelText('Medicine name'), 'Vitamin D');
  await u.type(screen.getByLabelText('Dose'), '2 tablets');
  await u.type(screen.getByLabelText('Time'), '07:00');
  await u.click(screen.getByRole('button', { name: 'Add' }));

  await u.click(screen.getAllByRole('button', { name: 'Edit Vitamin D' })[0]!);
  const newTime = screen.getByLabelText('New time');
  await u.clear(newTime);
  await u.type(newTime, '12:00');
  await u.click(screen.getByRole('button', { name: 'Save' }));

  expect(
    screen.getByText('This medicine is already in the list at that time'),
  ).toBeInTheDocument();
  expect(items()[0]).toContain('Vitamin D, 2 tablets, 07:00');
  expect(screen.getByLabelText('New time')).toBeInTheDocument();
});

test('Undo can be pressed several times, newest delete first', async () => {
  const u = userEvent.setup();
  render(<App />);

  await u.click(screen.getByRole('button', { name: 'Delete Eye drops' }));
  await u.click(screen.getByRole('button', { name: 'Delete Vitamin D' }));
  expect(screen.getByText('Deleted Vitamin D')).toBeInTheDocument();
  expect(items()).toHaveLength(2);

  await u.click(screen.getByRole('button', { name: 'Undo' }));
  expect(items().some((t) => t?.includes('Vitamin D'))).toBe(true);
  // The message now names the next one Undo would bring back.
  expect(screen.getByText('Deleted Eye drops')).toBeInTheDocument();

  await u.click(screen.getByRole('button', { name: 'Undo' }));
  expect(items()).toHaveLength(4);
  expect(items()[1]).toContain('Eye drops');
  expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
});

test('editing to a free time still works', async () => {
  const u = userEvent.setup();
  render(<App />);
  await u.click(screen.getByRole('button', { name: 'Edit Iron tablet' }));
  const newTime = screen.getByLabelText('New time');
  await u.clear(newTime);
  await u.type(newTime, '07:00');
  await u.click(screen.getByRole('button', { name: 'Save' }));
  expect(items()[0]).toContain('Iron tablet, 1 tablet, 07:00');
  expect(
    screen.queryByText('This medicine is already in the list at that time'),
  ).not.toBeInTheDocument();
});
