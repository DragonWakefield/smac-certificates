import React, { useState, useRef, useEffect } from 'react';
import Form from 'react-bootstrap/Form';
import FillWushuPDF from './WushuJudgesFiller';
import { fileSafe } from './formatDate';
import { Status, SubmitButton } from './ui';

function WushuJudgesCertificateForm() {
    const [data, setData] = useState({ Name: '', Serial: '', Image: null });
    const [preview, setPreview] = useState(null);
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState(null);
    const imageInput = useRef(null);

    // Keep an object URL for the photo preview, and free it when it changes
    useEffect(() => {
        if (!data.Image) {
            setPreview(null);
            return undefined;
        }
        const url = URL.createObjectURL(data.Image);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [data.Image]);

    const onChange = (event) => {
        const { name, value, files } = event.target;
        setData((prev) => ({ ...prev, [name]: files ? files[0] || null : value }));
    };

    const onSubmit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setStatus(null);
        try {
            await FillWushuPDF(data, `${fileSafe(data.Name)}-certificate.pdf`);
            setStatus({ type: 'success', text: `Judge certificate for ${data.Name.trim()} downloaded.` });
            setData({ Name: '', Serial: '', Image: null });
            if (imageInput.current) imageInput.current.value = '';
        } catch (err) {
            console.error(err);
            setStatus({ type: 'error', text: err.message || 'Something went wrong creating the certificate.' });
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="panels panels-single">
            <section className="panel">
                <div className="panel-head">
                    <h2>Judge certificate</h2>
                    <p>Enter the judge's details and photo to download their certificate.</p>
                </div>
                <Form onSubmit={onSubmit}>
                    <div className="judge-grid">
                        <div>
                            <Form.Group className="mb-3" controlId="wushu-name">
                                <Form.Label>Judge name</Form.Label>
                                <Form.Control name="Name" type="text" placeholder="e.g. Li Wei" autoComplete="off" value={data.Name} onChange={onChange} required />
                            </Form.Group>
                            <Form.Group className="mb-3" controlId="wushu-serial">
                                <Form.Label>Serial number</Form.Label>
                                <Form.Control name="Serial" type="text" placeholder="e.g. WJ-2025-001" autoComplete="off" value={data.Serial} onChange={onChange} required />
                            </Form.Group>
                            <Form.Group className="mb-3" controlId="wushu-image">
                                <Form.Label>Photo</Form.Label>
                                <Form.Control ref={imageInput} name="Image" type="file" accept="image/*" onChange={onChange} required />
                                <Form.Text>PNG or JPG works best.</Form.Text>
                            </Form.Group>
                        </div>
                        <div className={`photo-preview${preview ? ' has-photo' : ''}`} aria-hidden={!preview}>
                            {preview ? <img src={preview} alt="Selected judge" /> : <span>Photo preview</span>}
                        </div>
                    </div>
                    <SubmitButton busy={busy} label="Download certificate" busyLabel="Generating…" />
                    <Status status={status} />
                </Form>
            </section>
        </div>
    );
}

export default WushuJudgesCertificateForm;
