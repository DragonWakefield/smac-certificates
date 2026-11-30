import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';
import { formatDate } from './components/formatDate';

test('renders the SMAC form by default and switches to Wushu judges', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /rank certificates/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/rank/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /wushu judges/i }));
  expect(screen.getByRole('heading', { name: /wushu judge certificates/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/serial number/i)).toBeInTheDocument();
});

test('formats ISO dates for printing and passes other text through', () => {
  expect(formatDate('2025-04-05')).toBe('April 5, 2025');
  expect(formatDate(' 4/5/2025 ')).toBe('4/5/2025');
  expect(formatDate('')).toBe('');
});
