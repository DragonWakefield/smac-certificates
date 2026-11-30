// Pure helpers for turning a parsed CSV (array of row arrays) into certificate entries.

export const columnLetter = (index) => {
    let n = index + 1;
    let out = '';
    while (n > 0) {
        const r = (n - 1) % 26;
        out = String.fromCharCode(65 + r) + out;
        n = Math.floor((n - 1) / 26);
    }
    return out;
};

const PATTERNS = {
    Name: /name/i,
    Rank: /rank|sash|grade|level|belt/i,
    Date: /date|awarded|when/i,
};

// Guess which row holds headers and which columns map to Name/Rank/Date.
// Falls back to the original fixed layout: 2 header rows, A = Name, C = Rank, D = Date.
export const guessMapping = (rows) => {
    const fallback = { headerRows: 2, Name: 0, Rank: 2, Date: 3 };
    const limit = Math.min(rows.length, 5);
    for (let r = 0; r < limit; r += 1) {
        const row = rows[r] || [];
        const find = (re) => row.findIndex((cell) => re.test(String(cell || '')));
        const name = find(PATTERNS.Name);
        if (name === -1) continue;
        const rank = find(PATTERNS.Rank);
        const date = find(PATTERNS.Date);
        return {
            headerRows: r + 1,
            Name: name,
            Rank: rank === -1 ? fallback.Rank : rank,
            Date: date === -1 ? fallback.Date : date,
        };
    }
    const width = Math.max(0, ...rows.map((row) => row.length));
    return {
        headerRows: Math.min(fallback.headerRows, Math.max(rows.length - 1, 0)),
        Name: 0,
        Rank: width > 2 ? 2 : 'fixed',
        Date: width > 3 ? 3 : 'fixed',
    };
};

// A field source is either a column index or 'fixed' (use the fixed value for every row).
export const buildEntries = (rows, { headerRows, Name, Rank, Date }, fixed, selected) => {
    const pick = (row, source, fixedValue) =>
        source === 'fixed' ? fixedValue : String(row[source] ?? '').trim();

    return rows
        .map((row, index) => ({ row, index }))
        .filter(({ index }) => index >= headerRows && selected.has(index))
        .map(({ row }) => ({
            Name: pick(row, Name, ''),
            Rank: pick(row, Rank, fixed.Rank),
            Date: pick(row, Date, fixed.Date),
        }))
        .filter((entry) => entry.Name !== '');
};
