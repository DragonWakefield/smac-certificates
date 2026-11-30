import { PDFDocument } from 'pdf-lib';
import download from 'downloadjs';

const TEMPLATE_URL = `${process.env.PUBLIC_URL}/templates/wushujudge5.pdf`;

// pdf-lib can only embed PNG and JPEG. Anything else (WebP, GIF, HEIC that the
// browser can decode, etc.) is redrawn onto a canvas and exported as PNG.
const toEmbeddable = async (file) => {
    const type = (file.type || '').toLowerCase();
    if (type === 'image/png') return { kind: 'png', bytes: await file.arrayBuffer() };
    if (type === 'image/jpeg' || type === 'image/jpg') return { kind: 'jpg', bytes: await file.arrayBuffer() };

    const url = URL.createObjectURL(file);
    try {
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('This image format is not supported. Please use a PNG or JPG.'));
            el.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        return { kind: 'png', bytes: await blob.arrayBuffer() };
    } finally {
        URL.revokeObjectURL(url);
    }
};

const createCertificatePage = async (props, templateBytes) => {
    const pdfDoc = await PDFDocument.load(templateBytes);
    const form = pdfDoc.getForm();

    form.getTextField('name').setText((props.Name || '').trim());
    form.getTextField('serialNum').setText((props.Serial || '').trim());

    if (props.Image) {
        const { kind, bytes } = await toEmbeddable(props.Image);
        const image = kind === 'png' ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
        form.getButton('image').setImage(image);
    }

    form.flatten();
    return pdfDoc;
};

const FillWushuPDF = async (dataEntries, filename) => {
    const res = await fetch(TEMPLATE_URL);
    if (!res.ok) throw new Error(`Could not load certificate template (${res.status}).`);
    const templateBytes = await res.arrayBuffer();

    const entries = Array.isArray(dataEntries) ? dataEntries : [dataEntries];
    const finalPdfDoc = await PDFDocument.create();

    for (const entry of entries) {
        const singlePagePdf = await createCertificatePage(entry, templateBytes);
        const [importedPage] = await finalPdfDoc.copyPages(singlePagePdf, [0]);
        finalPdfDoc.addPage(importedPage);
    }

    const pdfBytes = await finalPdfDoc.save();
    download(pdfBytes, filename, 'application/pdf');
    return entries.length;
};

export default FillWushuPDF;
