import React from 'react';
import Spinner from 'react-bootstrap/Spinner';

export function SubmitButton({ busy, label, busyLabel }) {
    return (
        <button type="submit" className="btn-brand" disabled={busy}>
            {busy && <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />}
            <span>{busy ? busyLabel : label}</span>
        </button>
    );
}

export function Status({ status }) {
    if (!status) return null;
    return (
        <div className={`status status-${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>
            {status.text}
        </div>
    );
}
