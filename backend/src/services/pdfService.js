const PDFDocument = require('pdfkit');

function formatInr(amount) {
  return `INR ${Number(amount || 0).toFixed(2)}`;
}

function formatDate(dt) {
  if (!dt) return '-';
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return String(dt);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Streams a polished PDF receipt directly to the Express HTTP response.
 */
function streamReceiptPdf(res, receiptData) {
  const doc = new PDFDocument({ margin: 45, size: 'A4' });

  const fileName = `CableConnect-Receipt-${receiptData.receiptNumber || receiptData.transactionRef}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, doc.page.width, 95).fill('#101D35');
  doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text('CableConnect', 45, 28);
  doc.fillColor('#93C5FD').fontSize(10).font('Helvetica').text('Smart Digital Cable TV Payment Receipt', 45, 56);

  // Status Pill on Top Right
  doc.roundedRect(420, 30, 130, 30, 6).fill('#10B981');
  doc.fillColor('#FFFFFF').fontSize(11).font('Helvetica-Bold').text(
    String(receiptData.paymentStatus || 'PAID').toUpperCase(),
    420,
    39,
    { width: 130, align: 'center' }
  );

  doc.moveDown(3);
  let y = 115;

  // Meta & Customer Details Grid
  doc.fillColor('#1E293B').fontSize(11).font('Helvetica-Bold').text('Customer & Connection Details', 45, y);
  doc.text('Transaction Details', 320, y);

  y += 18;
  doc.fontSize(9.5).font('Helvetica').fillColor('#475569');
  doc.text(`Customer Name: ${receiptData.customerName}`, 45, y);
  doc.text(`Receipt No: ${receiptData.receiptNumber || '-'}`, 320, y);

  y += 15;
  doc.text(`Connection ID: ${receiptData.connectionId}`, 45, y);
  doc.text(`Transaction ID: ${receiptData.transactionRef}`, 320, y);

  y += 15;
  doc.text(`Set-Top Box: ${receiptData.stbNumber || '-'}`, 45, y);
  doc.text(`Payment Date: ${formatDate(receiptData.paidAt)}`, 320, y);

  y += 15;
  doc.text(`Cable Operator: ${receiptData.operatorName}`, 45, y);
  doc.text(`Payment Method: ${receiptData.paymentMethod || 'Online (Razorpay)'}`, 320, y);

  y += 28;
  doc.moveTo(45, y).lineTo(550, y).strokeColor('#E2E8F0').lineWidth(1).stroke();
  y += 16;

  // Channels Table Header
  doc.fillColor('#101D35').fontSize(11).font('Helvetica-Bold').text('Selected Channels & Package Breakdown', 45, y);
  y += 20;

  doc.rect(45, y, 505, 22).fill('#F3F6FB');
  doc.fillColor('#1E293B').fontSize(9).font('Helvetica-Bold');
  doc.text('Ch #', 52, y + 7);
  doc.text('Channel Name', 95, y + 7);
  doc.text('Category', 275, y + 7);
  doc.text('Plan Type', 385, y + 7);
  doc.text('Monthly Price', 465, y + 7, { width: 78, align: 'right' });

  y += 26;
  const channels = receiptData.channels || [];

  doc.font('Helvetica').fontSize(9).fillColor('#334155');
  channels.forEach((ch, idx) => {
    if (y > 700) {
      doc.addPage();
      y = 50;
    }
    if (idx % 2 === 1) {
      doc.rect(45, y - 3, 505, 18).fill('#FAFAFC');
    }
    doc.fillColor('#334155');
    doc.text(String(ch.channel_number || '-'), 52, y);
    doc.text(`${ch.name} (${ch.quality || 'SD'})`, 95, y, { width: 175 });
    doc.text(ch.category_name || '-', 275, y, { width: 105 });
    doc.text(ch.source_type === 'package' ? 'Package' : 'A-la-carte', 385, y);
    const priceText = ch.source_type === 'package' ? 'Included' : formatInr(ch.unit_price);
    doc.text(priceText, 465, y, { width: 78, align: 'right' });
    y += 18;
  });

  y += 14;
  doc.moveTo(310, y).lineTo(550, y).strokeColor('#CBD5E1').stroke();
  y += 12;

  const summaryRows = [];
  if (receiptData.packageName) {
    summaryRows.push([`Package (${receiptData.packageName})`, formatInr(receiptData.packageSubtotal)]);
  }
  summaryRows.push(['Individual Channels Subtotal', formatInr(receiptData.channelsSubtotal)]);
  summaryRows.push(['Network Capacity Fee (NCF)', formatInr(receiptData.ncfFee)]);
  summaryRows.push([`GST (${receiptData.taxPercent || 18}%)`, formatInr(receiptData.taxAmount)]);

  doc.fontSize(9.5).font('Helvetica').fillColor('#475569');
  summaryRows.forEach(([label, val]) => {
    doc.text(label, 310, y);
    doc.text(val, 445, y, { width: 105, align: 'right' });
    y += 16;
  });

  y += 4;
  doc.rect(305, y, 245, 28).fill('#101D35');
  doc.fillColor('#FFFFFF').fontSize(11).font('Helvetica-Bold');
  doc.text('Total Amount Paid', 315, y + 8);
  doc.text(formatInr(receiptData.totalAmount), 445, y + 8, { width: 98, align: 'right' });

  y += 48;
  doc.fillColor('#64748B').fontSize(8.5).font('Helvetica').text(
    'Note: This is a digitally verified CableConnect payment receipt. No physical operator visit or signature is required. ' +
      'Set-Top Box channel entitlements are confirmed by your local cable operator via the CableConnect Activation Queue.',
    45,
    y,
    { width: 505, align: 'left' }
  );

  doc.end();
}

module.exports = { streamReceiptPdf };
