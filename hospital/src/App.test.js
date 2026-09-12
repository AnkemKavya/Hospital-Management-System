import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

test('logs out back to the login page', () => {
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
});
