import { formatInr, type BookingDTO } from '@railverse/shared';

function escapePdfText(input: string): string {
  return input
    .replace(/₹/g, 'INR ')
    .replace(/→/g, '->')
    .replace(/·/g, '|')
    .replace(/—/g, '-')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

/**
 * Builds a valid single-page PDF 1.4 document bytes containing the structured RAILVERSE 3D
 * simulated boarding pass details and prominent DEMO TICKET disclaimer.
 */
export function buildDemoTicketPdfBytes(booking: BookingDTO): Uint8Array {
  const passengerNames =
    booking.passengers.map((p) => `${p.fullName} (${p.age}/${p.gender})`).join(', ') ||
    'Demo Traveler';
  const ref = booking.bookingReference ?? booking.pnr;

  const lines: Array<{ text: string; size: number; y: number; bold?: boolean }> = [
    { text: 'RAILVERSE 3D - SIMULATED DIGITAL RAILWAY PASS', size: 15, y: 760, bold: true },
    { text: 'DEMO TICKET - NOT VALID FOR TRAVEL', size: 12, y: 738, bold: true },
    { text: `Demo Booking Reference: ${ref}`, size: 11, y: 706, bold: true },
    { text: `Booking Status: ${booking.status}`, size: 11, y: 688 },
    { text: `Passenger(s): ${passengerNames}`, size: 11, y: 664 },
    { text: `Demo Train: #${booking.trainNumber} - ${booking.trainName}`, size: 11, y: 644 },
    {
      text: `Source Station: ${booking.originName} (${booking.originCode})`,
      size: 11,
      y: 624,
    },
    {
      text: `Destination Station: ${booking.destinationName} (${booking.destinationCode})`,
      size: 11,
      y: 604,
    },
    {
      text: `Journey Date & Departure: ${booking.departureDate} at ${booking.boardingTime} (Platform ${booking.platform})`,
      size: 11,
      y: 584,
    },
    { text: `Travel Class: ${booking.className} (${booking.classCode})`, size: 11, y: 564 },
    { text: `Coach Number: ${booking.coachNumber}`, size: 11, y: 544 },
    {
      text: `Simulated Berth / Seat: ${booking.berthCodes.join(', ')}${
        booking.preferredBerthCode ? ` (3D Pref: ${booking.preferredBerthCode})` : ''
      }`,
      size: 11,
      y: 524,
    },
    { text: '------------------------------------------------------------------', size: 10, y: 498 },
    { text: `Base Fare: ${formatInr(booking.fare.baseFareInr)}`, size: 10, y: 478 },
    { text: `Catering: ${formatInr(booking.fare.cateringChargeInr)}`, size: 10, y: 462 },
    { text: `GST & Convenience Fee: ${formatInr(booking.fare.gstInr + booking.fare.convenienceFeeInr)}`, size: 10, y: 446 },
    { text: `Total Demo Fare: ${formatInr(booking.fare.totalFareInr)}`, size: 12, y: 424, bold: true },
    { text: '------------------------------------------------------------------', size: 10, y: 400 },
    { text: `Demo Verification Path: /verify/${ref}`, size: 10, y: 380 },
    { text: booking.allocationNote, size: 9, y: 356 },
    { text: booking.documentNotice ?? 'DEMO TICKET - NOT VALID FOR TRAVEL', size: 10, y: 336, bold: true },
  ];

  const streamOps = [
    '0.04 0.05 0.06 rg',
    '36 300 540 490 re f',
    '0.90 0.83 0.54 RG',
    '1.5 w',
    '36 300 540 490 re S',
    '0.08 0.42 0.34 rg',
    '36 726 540 64 re f',
  ];

  for (const line of lines) {
    const fontKey = line.bold ? '/F2' : '/F1';
    if (line.y >= 726) {
      streamOps.push('0.96 0.91 0.70 rg');
    } else {
      streamOps.push('0.95 0.95 0.95 rg');
    }
    streamOps.push(`BT ${fontKey} ${line.size} Tf 54 ${line.y} Td (${escapePdfText(line.text)}) Tj ET`);
  }

  const contentStream = `${streamOps.join('\n')}\n`;
  const encoder = new TextEncoder();
  const contentLen = encoder.encode(contentStream).length;

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 820] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${contentLen} >>\nstream\n${contentStream}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(encoder.encode(pdf).length);
    pdf += obj;
  }

  const xrefOffset = encoder.encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]!).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return encoder.encode(pdf);
}

export function downloadDemoTicketPdf(booking: BookingDTO): string {
  const bytes = buildDemoTicketPdfBytes(booking);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: 'application/pdf' });
  const ref = booking.bookingReference ?? booking.pnr;
  const filename = `RAILVERSE-${ref}.pdf`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
