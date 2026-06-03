// utils/exportPdf.js
const PDFDocument = require('pdfkit');

const exportToPdf = (res, title, headers, rows) => {
  const doc = new PDFDocument({ margin: 40 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${title.replace(/\s/g,'_')}.pdf"`);
  doc.pipe(res);

  // Header
  doc.fontSize(18).font('Helvetica-Bold').text('TZW Fire Extinguisher Management', { align: 'center' });
  doc.fontSize(13).font('Helvetica').text(title, { align: 'center' });
  doc.fontSize(9).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
  doc.moveDown();

  // Table headers
  const colWidth = (doc.page.width - 80) / headers.length;
  let x = 40;
  doc.fontSize(9).font('Helvetica-Bold');
  headers.forEach(h => {
    doc.text(h, x, doc.y, { width: colWidth, continued: false });
    x += colWidth;
  });
  doc.moveDown(0.3);
  doc.moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).stroke();
  doc.moveDown(0.3);

  // Table rows
  doc.font('Helvetica').fontSize(8);
  rows.forEach((row, i) => {
    if (doc.y > doc.page.height - 80) doc.addPage();
    x = 40;
    const bg = i % 2 === 0 ? '#f9f9f9' : '#ffffff';
    row.forEach(cell => {
      doc.text(String(cell ?? ''), x, doc.y, { width: colWidth });
      x += colWidth;
    });
    doc.moveDown(0.4);
  });

  doc.end();
};

module.exports = { exportToPdf };