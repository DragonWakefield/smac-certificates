import React, { useState, useRef } from 'react';
import Form from 'react-bootstrap/Form';
import Papa from 'papaparse';
import FillPDF from './pdfFiller';
import { fileSafe } from './formatDate';
import { Status, SubmitButton } from './ui';
import { RANKS } from './ranks';
import CsvReview from './CsvReview';


const today = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const EMPTY = { Name: '', Rank: '', Date: today() };

function SMACCertificateForm() {
    const [data, setData] = useState(EMPTY);
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState(null);

    const [bulkBusy, setBulkBusy] = useState(false);
    const [bulkStatus, setBulkStatus] = useState(null);
    const [dragging, setDragging] = useState(false);
    const [csv, setCsv] = useState(null);
    const fileInput = useRef(null);

    const onChange = (event) => {
        const { name, value } = event.target;
        setData((prev) => ({ ...prev, [name]: value }));
    };

    const onSubmit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setStatus(null);
        try {
            await FillPDF(data, `${fileSafe(data.Name)}-certificate.pdf`);
            setStatus({ type: 'success', text: `Certificate for ${data.Name.trim()} downloaded.` });
            setData((prev) => ({ ...prev, Name: '' }));
        } catch (err) {
            console.error(err);
            setStatus({ type: 'error', text: err.message || 'Something went wrong creating the certificate.' });
        } finally {
            setBusy(false);
        }
    };

    const processCSV = (file) => {
        if (!file) return;
        if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv') {
            setBulkStatus({ type: 'error', text: `"${file.name}" isn't a CSV file.` });
            return;
        }

        setBulkBusy(true);
        setBulkStatus(null);

        Papa.parse(file, {
            skipEmptyLines: true,
            complete: (results) => {
                setBulkBusy(false);
                const rows = results.data.filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''));
                if (rows.length === 0) {
                    setBulkStatus({ type: 'error', text: `"${file.name}" is empty.` });
                    return;
                }
                setCsv({ fileName: file.name, rows, key: Date.now() });
            },
            error: (err) => {
                console.error('Error parsing CSV:', err);
                setBulkStatus({ type: 'error', text: `Could not read the CSV: ${err.message}` });
                setBulkBusy(false);
            },
        });
    };

    const onFilePicked = (event) => {
        processCSV(event.target.files[0]);
        // Reset so picking the same file again still triggers a change
        event.target.value = '';
    };

    const onDrop = (event) => {
        event.preventDefault();
        setDragging(false);
        if (!bulkBusy) processCSV(event.dataTransfer.files[0]);
    };

    return (
        <div className="panels">
            <section className="panel">
                <div className="panel-head">
                    <h2>Single certificate</h2>
                    <p>Fill in a student's details to download one certificate.</p>
                </div>
                <Form onSubmit={onSubmit}>
                    <Form.Group className="mb-3" controlId="smac-name">
                        <Form.Label>Student name</Form.Label>
                        <Form.Control
                            name="Name"
                            type="text"
                            placeholder="e.g. Jane Smith"
                            autoComplete="off"
                            value={data.Name}
                            onChange={onChange}
                            required
                        />
                    </Form.Group>
                    <div className="field-row">
                        <Form.Group className="mb-3" controlId="smac-rank">
                            <Form.Label>Rank</Form.Label>
                            <Form.Select name="Rank" value={data.Rank} onChange={onChange} required>
                                <option value="" disabled>Select a rank…</option>
                                {RANKS.map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                        <Form.Group className="mb-3" controlId="smac-date">
                            <Form.Label>Date awarded</Form.Label>
                            <Form.Control name="Date" type="date" value={data.Date} onChange={onChange} required />
                        </Form.Group>
                    </div>
                    <SubmitButton busy={busy} label="Download certificate" busyLabel="Generating…" />
                    <Status status={status} />
                </Form>
            </section>

            <section className="panel">
                <div className="panel-head">
                    <h2>Bulk from CSV</h2>
                    <p>Generate every certificate in a spreadsheet as one PDF.</p>
                </div>
                <label
                    className={`dropzone${dragging ? ' is-dragging' : ''}${bulkBusy ? ' is-busy' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                >
                    <input
                        ref={fileInput}
                        type="file"
                        accept=".csv,text/csv"
                        onChange={onFilePicked}
                        disabled={bulkBusy}
                        className="visually-hidden"
                    />
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                        <path d="M14 3v5h5" />
                        <path d="M12 18v-6M9 15l3-3 3 3" />
                    </svg>
                    {bulkBusy ? (
                        <span className="dropzone-title">Reading file…</span>
                    ) : (
                        <>
                            <span className="dropzone-title">Drop a CSV here or <u>browse</u></span>
                            <span className="dropzone-sub">You'll pick the columns and rows before generating</span>
                        </>
                    )}
                </label>
                <Status status={bulkStatus} />
            </section>

            {csv && (
                <CsvReview
                    key={csv.key}
                    fileName={csv.fileName}
                    rows={csv.rows}
                    defaultDate={data.Date}
                    onClose={() => setCsv(null)}
                />
            )}
        </div>
    );
}

export default SMACCertificateForm;
