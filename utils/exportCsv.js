// utils/exportCsv.js
// Streams an array of rows to the client as a downloadable CSV file.
// Signature mirrors exportToPdf: (res, filename, headers, rows)

const escapeCell = (value) => {
  const cell = value === null || value === undefined ? '' : String(value);
  // Quote the cell if it contains a comma, quote, or newline; double up inner quotes.
  if (/[",\n\r]/.test(cell)) {
    return `"${cell.replace(/"/g, '""')}"`;
  }
  return cell;
};

const exportToCsv = (res, filename, headers, rows) => {
  const safeName = String(filename).replace(/\s+/g, '_');
  const lines = [];

  lines.push(headers.map(escapeCell).join(','));
  rows.forEach((row) => lines.push(row.map(escapeCell).join(',')));

  // Prepend a UTF-8 BOM so Excel renders accents/symbols correctly.
  const csv = '﻿' + lines.join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}.csv"`);
  res.status(200).send(csv);
};

module.exports = { exportToCsv };
