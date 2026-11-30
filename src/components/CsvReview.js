import React, { useEffect, useMemo, useRef, useState } from 'react';
import Form from 'react-bootstrap/Form';
import Spinner from 'react-bootstrap/Spinner';
import FillPDF from './pdfFiller';
import { RANKS } from './ranks';
import { columnLetter, guessMapping, buildEntries } from './csvMapping';
import { formatDate } from './formatDate';
import { Status } from './ui';


const FIELDS = [
    { key: 'Name', label: 'Name', allowFixed: false },
    { key: 'Rank', label: 'Rank', allowFixed: true },
    { key: 'Date', label: 'Date', allowFixed: true },
];

const nonEmptyRows = (rows, headerRows, nameCol) => {
    const set = new Set();
    rows.forEach((row, i) => {
        if (i >= headerRows && String(row[nameCol] ?? '').trim() !== '') set.add(i);
    });
    return set;
};

function CsvReview({ fileName, rows, defaultDate, onClose }) {
    const initial = useMemo(() => guessMapping(rows), [rows]);
    const width = useMemo(() => Math.max(1, ...rows.map((r) => r.length)), [rows]);

    const [mapping, setMapping] = useState(initial);
    const [fixed, setFixed] = useState({ Rank: '', Date: defaultDate });
    const [selected, setSelected] = useState(() => nonEmptyRows(rows, initial.headerRows, initial.Name));
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState(null);
    const panel = useRef(null);

    // Bring the review into view when a file is loaded
    useEffect(() => {
        if (panel.current && panel.current.scrollIntoView) {
            panel.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, []);

    // Only label columns from the last header row if it looks like real headings,
    // not a single title cell such as "Spring 2026"
    const lastHeader = mapping.headerRows > 0 ? rows[mapping.headerRows - 1] || [] : [];
    const headerRow = lastHeader.filter((c) => String(c ?? '').trim() !== '').length >= 2 ? lastHeader : [];
    const columnName = (i) => {
        const h = String(headerRow[i] ?? '').trim();
        return h ? `${columnLetter(i)} · ${h}` : `Column ${columnLetter(i)}`;
    };

    const dataRowIndexes = rows.map((_, i) => i).filter((i) => i >= mapping.headerRows);
    const entries = buildEntries(rows, mapping, fixed, selected);
    const allSelected = dataRowIndexes.length > 0 && dataRowIndexes.every((i) => selected.has(i));

    const setField = (key, value) => {
        const source = value === 'fixed' ? 'fixed' : Number(value);
        setMapping((prev) => ({ ...prev, [key]: source }));
        if (key === 'Name') setSelected(nonEmptyRows(rows, mapping.headerRows, source));
    };

    const setHeaderRows = (value) => {
        const n = Number(value);
        setMapping((prev) => ({ ...prev, headerRows: n }));
        setSelected(nonEmptyRows(rows, n, mapping.Name));
    };

    const toggleRow = (i) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(i)) next.delete(i);
            else next.add(i);
            return next;
        });
    };

    const toggleAll = () => {
        setSelected(allSelected ? new Set() : new Set(dataRowIndexes));
    };

    const missingFixed = FIELDS.filter((f) => mapping[f.key] === 'fixed' && !fixed[f.key]);
    const canGenerate = entries.length > 0 && missingFixed.length === 0 && !busy;

    const generate = async () => {
        setBusy(true);
        setStatus(null);
        try {
            const count = await FillPDF(entries, 'All-Certificates.pdf');
            setStatus({ type: 'success', text: `${count} certificate${count === 1 ? '' : 's'} downloaded as All-Certificates.pdf.` });
        } catch (err) {
            console.error(err);
            setStatus({ type: 'error', text: err.message || 'Could not generate certificates.' });
        } finally {
            setBusy(false);
        }
    };

    const mappedField = (i) => FIELDS.find((f) => mapping[f.key] === i);
    const preview = (row, key) => {
        const source = mapping[key];
        const value = source === 'fixed' ? fixed[key] : String(row[source] ?? '').trim();
        return key === 'Date' ? formatDate(value) : value;
    };

    return (
        <section ref={panel} className="panel review" aria-label="Review CSV">
            <div className="review-head">
                <div className="panel-head">
                    <h2>Review {fileName}</h2>
                    <p>{rows.length} rows · {width} columns. Choose which columns to use and which rows to print.</p>
                </div>
                <button type="button" className="btn-ghost" onClick={onClose}>Choose another file</button>
            </div>

            <div className="mapping">
                <Form.Group controlId="csv-header-rows">
                    <Form.Label>Header rows to skip</Form.Label>
                    <Form.Select value={mapping.headerRows} onChange={(e) => setHeaderRows(e.target.value)}>
                        {[0, 1, 2, 3, 4, 5].filter((n) => n < rows.length).map((n) => (
                            <option key={n} value={n}>{n === 0 ? 'None' : `First ${n}`}</option>
                        ))}
                    </Form.Select>
                </Form.Group>

                {FIELDS.map((f) => (
                    <Form.Group key={f.key} controlId={`csv-map-${f.key}`}>
                        <Form.Label><span className={`chip chip-${f.key}`}>{f.label}</span> comes from</Form.Label>
                        <Form.Select value={mapping[f.key]} onChange={(e) => setField(f.key, e.target.value)}>
                            {Array.from({ length: width }, (_, i) => (
                                <option key={i} value={i}>{columnName(i)}</option>
                            ))}
                            {f.allowFixed && <option value="fixed">Same for everyone…</option>}
                        </Form.Select>
                        {mapping[f.key] === 'fixed' && f.key === 'Rank' && (
                            <Form.Select
                                className="mt-2"
                                aria-label="Rank for everyone"
                                value={fixed.Rank}
                                onChange={(e) => setFixed((p) => ({ ...p, Rank: e.target.value }))}
                            >
                                <option value="" disabled>Select a rank…</option>
                                {RANKS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </Form.Select>
                        )}
                        {mapping[f.key] === 'fixed' && f.key === 'Date' && (
                            <Form.Control
                                className="mt-2"
                                type="date"
                                aria-label="Date for everyone"
                                value={fixed.Date}
                                onChange={(e) => setFixed((p) => ({ ...p, Date: e.target.value }))}
                            />
                        )}
                    </Form.Group>
                ))}
            </div>

            <div className="table-wrap">
                <table className="csv-table">
                    <thead>
                        <tr>
                            <th className="col-check">
                                <input type="checkbox" aria-label="Select all rows" checked={allSelected} onChange={toggleAll} />
                            </th>
                            <th className="col-num">#</th>
                            {Array.from({ length: width }, (_, i) => {
                                const f = mappedField(i);
                                return (
                                    <th key={i} className={f ? `mapped mapped-${f.key}` : ''}>
                                        <span className="col-letter">{columnLetter(i)}</span>
                                        {f && <span className={`chip chip-${f.key}`}>{f.label}</span>}
                                    </th>
                                );
                            })}
                            <th className="col-out">Prints as</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, r) => {
                            const isHeader = r < mapping.headerRows;
                            const isSelected = selected.has(r);
                            return (
                                <tr key={r} className={isHeader ? 'is-header' : isSelected ? '' : 'is-off'}>
                                    <td className="col-check">
                                        {!isHeader && (
                                            <input
                                                type="checkbox"
                                                aria-label={`Include row ${r + 1}`}
                                                checked={isSelected}
                                                onChange={() => toggleRow(r)}
                                            />
                                        )}
                                    </td>
                                    <td className="col-num">{r + 1}</td>
                                    {Array.from({ length: width }, (_, i) => {
                                        const f = mappedField(i);
                                        return (
                                            <td key={i} className={f && !isHeader ? `mapped mapped-${f.key}` : ''}>
                                                {row[i]}
                                            </td>
                                        );
                                    })}
                                    <td className="col-out">
                                        {isHeader ? <span className="muted">header</span> : isSelected && preview(row, 'Name') ? (
                                            <>
                                                <strong>{preview(row, 'Name')}</strong>
                                                <span className="muted"> · {preview(row, 'Rank') || '—'} · {preview(row, 'Date') || '—'}</span>
                                            </>
                                        ) : <span className="muted">skipped</span>}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="review-foot">
                <span className="review-count">
                    {entries.length} certificate{entries.length === 1 ? '' : 's'} selected
                    {missingFixed.length > 0 && <span className="muted"> · choose a {missingFixed.map((f) => f.label.toLowerCase()).join(' and ')} for everyone</span>}
                </span>
                <button type="button" className="btn-brand btn-inline" onClick={generate} disabled={!canGenerate}>
                    {busy && <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />}
                    <span>{busy ? 'Generating…' : `Generate ${entries.length} certificate${entries.length === 1 ? '' : 's'}`}</span>
                </button>
            </div>
            <Status status={status} />
        </section>
    );
}

export default CsvReview;
