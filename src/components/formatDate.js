import { StandardFontEmbedder, StandardFonts } from 'pdf-lib';

// pdf-lib draws form text in Helvetica, so measure with the same font
const helvetica = StandardFontEmbedder.for(StandardFonts.Helvetica);

// The SMAC template's Date box: 150pt wide at 18pt. Minus pdf-lib's inner padding
// and a little breathing room. pdfFiller passes the real values from the template.
export const DATE_BOX = { maxWidth: 144, fontSize: 18 };

const parseIso = (text) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match) return null;
    const [, y, m, d] = match.map(Number);
    // Build in UTC so the day never shifts with the viewer's timezone
    return new Date(Date.UTC(y, m - 1, d));
};

const style = (date, options) => date.toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });

// Ways to write a date, longest first:
// "September 30, 2026" → "Sep 30, 2026" → "9/30/2026".
// Anything that isn't an ISO date (e.g. typed in a CSV) is kept exactly as typed.
export const dateVariants = (value) => {
    const text = (value || '').trim();
    const date = parseIso(text);
    if (!date) return [text];
    return [
        style(date, { year: 'numeric', month: 'long', day: 'numeric' }),
        style(date, { year: 'numeric', month: 'short', day: 'numeric' }),
        style(date, { year: 'numeric', month: 'numeric', day: 'numeric' }),
    ];
};

export const textWidth = (text, fontSize) => helvetica.widthOfTextAtSize(text, fontSize);

// The longest way of writing the date that fits the box. If even the shortest
// doesn't fit, returns it with a smaller font size that does.
export const fitDate = (value, { maxWidth, fontSize } = DATE_BOX) => {
    const variants = dateVariants(value);
    const fits = variants.find((v) => textWidth(v, fontSize) <= maxWidth);
    if (fits !== undefined) return { text: fits, fontSize };

    const text = variants[variants.length - 1];
    const width = textWidth(text, fontSize);
    const shrunk = Math.max(6, Math.floor(((fontSize * maxWidth) / width) * 10) / 10);
    return { text, fontSize: shrunk };
};

// Date as it will print in the default SMAC box (used for previews)
export const formatDate = (value) => fitDate(value).text;

// Safe filename fragment from a person's name
export const fileSafe = (value) =>
    (value || 'certificate').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-') || 'certificate';
