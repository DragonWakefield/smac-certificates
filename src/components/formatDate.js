// Turn an ISO date (what <input type="date"> produces, e.g. "2025-04-05")
// into "April 5, 2025" for printing. Anything else is passed through as typed.
export const formatDate = (value) => {
    const text = (value || '').trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match) return text;
    const [, y, m, d] = match.map(Number);
    // Build in UTC so the day never shifts with the viewer's timezone
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
    });
};

// Safe filename fragment from a person's name
export const fileSafe = (value) =>
    (value || 'certificate').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-') || 'certificate';
