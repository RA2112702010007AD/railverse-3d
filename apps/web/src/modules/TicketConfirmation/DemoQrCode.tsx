import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';

/**
 * Generates an inline SVG scannable QR code pointing strictly to the RAILVERSE 3D demo verification route.
 * Uses champagne-gold contrast styling and explicit DEMO VERIFY labeling so it never mimics an official IRCTC QR.
 */
export function DemoQrCode({
  bookingReference,
  size = 112,
}: {
  bookingReference: string;
  size?: number;
}) {
  const verifyPath = `/verify/${encodeURIComponent(bookingReference)}?demo=1`;
  const verifyUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'http://localhost:5173';
    return `${origin}${verifyPath}`;
  }, [verifyPath]);

  const [svgMarkup, setSvgMarkup] = useState<string>('');

  useEffect(() => {
    let active = true;
    void QRCode.toString(verifyUrl, {
      type: 'svg',
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#090B0E',
        light: '#F4E7B2',
      },
    })
      .then((svg) => {
        if (active) setSvgMarkup(svg);
      })
      .catch(() => {
        if (active) setSvgMarkup('');
      });

    return () => {
      active = false;
    };
  }, [verifyUrl]);

  return (
    <div
      data-testid="demo-ticket-qr"
      data-verify-url={verifyUrl}
      className="inline-flex flex-col items-center rounded-2xl border border-[#E6D38A]/45 bg-[#090B0E]/85 p-2 shadow-lg"
    >
      <div
        style={{ width: size, height: size }}
        className="overflow-hidden rounded-lg bg-[#F4E7B2] p-1"
        aria-label={`Demo QR verification code for ${bookingReference}`}
        dangerouslySetInnerHTML={svgMarkup ? { __html: svgMarkup } : undefined}
      />
      <span className="mt-1.5 text-[9px] font-bold tracking-[0.18em] uppercase text-[#E6D38A]">
        DEMO VERIFY QR
      </span>
    </div>
  );
}
