import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../../../test/renderApp';

test('a route that does not exist shows "Not found"', async () => {
  renderApp('/does/not/exist');

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Not found' }),
  ).toBeInTheDocument();
});

test('links to the main view', async () => {
  renderApp('/does/not/exist');

  const main = within(screen.getByRole('main'));
  await userEvent.click(await main.findByRole('link'));

  expect(
    await screen.findByRole('heading', { name: 'Top music podcasts' }),
  ).toBeInTheDocument();
});
