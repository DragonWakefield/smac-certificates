import { PDFDocument } from 'pdf-lib';
import download from 'downloadjs';
import { formatDate } from './formatDate';

const TEMPLATE_URL = `${process.env.PUBLIC_URL}/templates/cert2.pdf`;

// Fill one copy of the template and return it as a standalone document
const createCertificatePage = async (props, templateBytes) => {
    const pdfDoc = await PDFDocument.load(templateBytes);
    const form = pdfDoc.getForm();
    form.getTextField('Name').setText((props.Name || '').trim());
    form.getTextField('Rank').setText((props.Rank || '').trim());
    form.getTextField('Date').setText(formatDate(props.Date));

    form.flatten();
    return pdfDoc;
};

// Build one PDF (one page per entry) and download it. Resolves to the page count.
const FillPDF = async (dataEntries, filename) => {
    const res = await fetch(TEMPLATE_URL);
    if (!res.ok) throw new Error(`Could not load certificate template (${res.status}).`);
    const templateBytes = await res.arrayBuffer();

    const entries = Array.isArray(dataEntries) ? dataEntries : [dataEntries];
    if (entries.length === 0) throw new Error('There are no certificates to generate.');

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

export default FillPDF;
