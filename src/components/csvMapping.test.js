import { render, screen, fireEvent } from '@testing-library/react';
import { columnLetter, guessMapping, buildEntries } from './csvMapping';
import CsvReview from './CsvReview';

test('column letters', () => {
  expect(columnLetter(0)).toBe('A');
  expect(columnLetter(25)).toBe('Z');
  expect(columnLetter(26)).toBe('AA');
});

test('guesses columns from a header row', () => {
  const rows = [['Student Name', 'Email', 'Date', 'Sash'], ['Jane', 'j@x', '2025-01-01', 'Blue Sash']];
  expect(guessMapping(rows)).toEqual({ headerRows: 1, Name: 0, Rank: 3, Date: 2 });
});

test('falls back to the original layout (2 header rows, A/C/D)', () => {
  const rows = [['Grading'], ['Spring'], ['Jane', '', 'Blue Sash', '2025-01-01']];
  expect(guessMapping(rows)).toEqual({ headerRows: 2, Name: 0, Rank: 2, Date: 3 });
});

test('builds entries from selected rows, with fixed values and blank names dropped', () => {
  const rows = [['Name', 'Rank'], ['Jane', 'Blue Sash'], ['', 'Green Sash'], ['Tom', 'Brown Sash'], ['Ann', 'Yellow Sash']];
  const entries = buildEntries(
    rows,
    { headerRows: 1, Name: 0, Rank: 1, Date: 'fixed' },
    { Rank: '', Date: '2025-06-01' },
    new Set([1, 2, 3]),
  );
  expect(entries).toEqual([
    { Name: 'Jane', Rank: 'Blue Sash', Date: '2025-06-01' },
    { Name: 'Tom', Rank: 'Brown Sash', Date: '2025-06-01' },
  ]);
});

test('review screen lets you untick rows and remap columns', () => {
  const rows = [['Name', 'Rank', 'Date'], ['Jane', 'Blue Sash', '2025-01-01'], ['Tom', 'Green Sash', '2025-01-01']];
  render(<CsvReview fileName="t.csv" rows={rows} defaultDate="2025-02-02" onClose={() => {}} />);
  expect(screen.getByText('2 certificates selected')).toBeInTheDocument();

  fireEvent.click(screen.getByLabelText('Include row 3'));
  expect(screen.getByText('1 certificate selected')).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Rank comes from/), { target: { value: 'fixed' } });
  expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Rank for everyone'), { target: { value: 'Brown Sash' } });
  expect(screen.getByRole('button', { name: /generate 1 certificate/i })).toBeEnabled();
});
