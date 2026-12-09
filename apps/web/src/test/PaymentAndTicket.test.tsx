import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BookingDTO } from '@railverse/shared';
import { PaymentPage } from '../modules/Payment/PaymentPage';
import { TicketConfirmationPage } from '../modules/TicketConfirmation/TicketConfirmationPage';
import { VerifyDemoTicketPage } from '../modules/TicketConfirmation/VerifyDemoTicketPage';
import { buildDemoTicketPdfBytes } from '../modules/TicketConfirmation/ticketPdf';
import { railwayApi } from '../services/railwayApi';
import { useBookingStore } from '../store/useBookingStore';

const MOCK_BOOKING: BookingDTO = {
  id: 'bkg-test-01',
  bookingReference: 'RV-DEMO-A1B2-C3D4',
  pnr: 'RV-DEMO-A1B2-C3D4',
  isDemoBooking: true,
  documentNotice: 'SIMULATED DEMO BOOKING — NOT A VALID INDIAN RAILWAYS TRAVEL DOCUMENT',
  userId: 'usr-demo',
  trainNumber: '14810',
  trainName: 'Jaisalmer Swarna Express',
  journeyName: 'Complete 6-Class Indian Rake',
  originCode: 'JP',
  originName: 'Jaipur Jn',
  destinationCode: 'JSM',
  destinationName: 'Jaisalmer',
  departureDate: '2027-10-14',
  boardingTime: '16:10',
  platform: 'PF 04',
  coachNumber: 'B1',
  classCode: '3A',
  className: 'AC Three Tier',
  berthCodes: ['19-LB'],
  preferredBerthCode: '17-LB',
  allocationNote: 'Simulated demo allocation based on your 3D berth preference',
  passengers: [{ fullName: 'Meera Kapoor', age: 28, gender: 'F', berthPreference: 'LOWER' }],
  fare: {
    trainNumber: '14810',
    coachNumber: 'B1',
    classCode: '3A',
    unitCount: 1,
    baseFareInr: 1420,
    cateringChargeInr: 0,
    gstInr: 71,
    convenienceFeeInr: 35,
    totalFareInr: 1526,
    currency: 'INR',
  },
  status: 'CONFIRMED',
  createdAt: '2027-10-10T10:00:00.000Z',
  confirmedAt: '2027-10-10T10:01:00.000Z',
};

describe('Payment Sandbox & Digital Demo Ticket', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('collects zero real card numbers and handles simulated failed payment flow cleanly', async () => {
    useBookingStore.setState({
      selectedClass: '3A',
      selectedBerth: {
        id: '3a-17-LB',
        code: '17-LB',
        berthNumber: 17,
        row: 3,
        column: 0,
        position: 'LOWER',
        status: 'AVAILABLE',
        fareInr: 1420,
        localPosition: [0, 1.32, -0.68],
        cameraEyePosition: [0, 2.37, -0.2],
        cameraLookAt: [0, 2.33, -12],
        windowSide: 'NORTH',
      },
      passengers: [{ fullName: 'Meera Kapoor', age: 28, gender: 'F', berthPreference: 'LOWER' }],
      train: {
        id: 'trn-14810',
        trainNumber: '14810',
        name: 'Jaisalmer Swarna Express',
        journeyName: 'Complete 6-Class Indian Rake',
        durationLabel: '5h 30m',
        originCode: 'JP',
        originName: 'Jaipur Jn',
        destinationCode: 'JSM',
        destinationName: 'Jaisalmer',
        departureTime: '16:10',
        arrivalTime: '21:40',
        departureDate: '2027-10-14',
        boardingPlatform: 'PF 04',
        trainType: 'Full 6-Class Superfast LHB',
        isIllustrativeLayout: true,
        coaches: [
          {
            id: 'c-b1',
            coachNumber: 'B1',
            classCode: '3A',
            className: 'AC Three Tier',
            displaySubtitle: '3A',
            layoutLabel: '64 berths',
            perkLabel: 'Ladders',
            fareInr: 1420,
            fareUnitLabel: 'per guest',
            totalUnits: 64,
            availableUnits: 58,
            trackOffsetX: 0,
            accentHex: '#38BDF8',
            isIllustrativeLayout: true,
            layoutSourceLabel: 'Illustrative demo layout',
            interiorCameraDefault: { position: [0, 2.37, -0.2], lookAt: [0, 2.33, -12] },
            berths: [],
          },
        ],
      },
    });

    vi.spyOn(railwayApi, 'calculateFare').mockResolvedValue(MOCK_BOOKING.fare);
    vi.spyOn(railwayApi, 'createBooking').mockResolvedValue({
      ...MOCK_BOOKING,
      status: 'PENDING_PAYMENT',
    });
    vi.spyOn(railwayApi, 'createPaymentIntent').mockResolvedValue({
      id: 'pay_test1',
      bookingId: MOCK_BOOKING.id,
      amountInr: 1526,
      currency: 'INR',
      method: 'UPI',
      status: 'INITIATED',
      isSimulated: true,
      sandboxNotice: 'SIMULATED',
      providerRef: 'SIM-PAY-01',
      createdAt: '2027-10-10T10:00:00.000Z',
    });
    vi.spyOn(railwayApi, 'markPaymentPending').mockResolvedValue({
      id: 'pay_test1',
      bookingId: MOCK_BOOKING.id,
      amountInr: 1526,
      currency: 'INR',
      method: 'UPI',
      status: 'PENDING',
      isSimulated: true,
      sandboxNotice: 'SIMULATED',
      providerRef: 'SIM-PAY-01',
      createdAt: '2027-10-10T10:00:00.000Z',
    });
    vi.spyOn(railwayApi, 'verifyPayment').mockRejectedValue(
      new Error('Simulated payment declined for RV-DEMO-A1B2-C3D4')
    );

    render(
      <MemoryRouter>
        <PaymentPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/SIMULATED PAYMENT SANDBOX/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Test Card Token/i }));
    expect(screen.getByText(/Zero Real Card Collection/i)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/card number/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Simulate Failed Payment/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Simulated Payment Declined/i);
    });
  });

  it('renders dark Digital Demo Ticket with all required fields, notice, QR code, and valid PDF output', async () => {
    vi.spyOn(railwayApi, 'getBookingByPnr').mockResolvedValue(MOCK_BOOKING);
    vi.spyOn(railwayApi, 'getBookingPayments').mockResolvedValue([
      {
        id: 'pay_ok1',
        bookingId: MOCK_BOOKING.id,
        amountInr: 1526,
        currency: 'INR',
        method: 'UPI',
        status: 'SUCCEEDED',
        isSimulated: true,
        sandboxNotice: 'SIMULATED',
        providerRef: 'SIM-PAY-OK1',
        createdAt: '2027-10-10T10:00:00.000Z',
      },
    ]);

    render(
      <MemoryRouter initialEntries={['/ticket/RV-DEMO-A1B2-C3D4']}>
        <Routes>
          <Route path="/ticket/:pnr" element={<TicketConfirmationPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Meera Kapoor')).toBeInTheDocument();
    });

    expect(screen.getAllByText(/DEMO TICKET — NOT VALID FOR TRAVEL/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Demo Train #14810 · Jaisalmer Swarna Express/i)).toBeInTheDocument();
    expect(screen.getByText(/Jaipur Jn \(JP\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Jaisalmer \(JSM\)/i)).toBeInTheDocument();
    expect(screen.getByText(/2027-10-14 · 16:10/i)).toBeInTheDocument();
    expect(screen.getAllByText(/AC Three Tier \(3A\)/i).length).toBeGreaterThan(0);
    expect(screen.getByText('B1')).toBeInTheDocument();
    expect(screen.getAllByText('19-LB').length).toBeGreaterThan(0);
    expect(screen.getAllByText('RV-DEMO-A1B2-C3D4').length).toBeGreaterThan(0);
    expect(screen.getByText(/Status: CONFIRMED/i)).toBeInTheDocument();
    expect(screen.getByText(/Demo Fare: ₹1,526/i)).toBeInTheDocument();

    const qrWrap = screen.getByTestId('demo-ticket-qr');
    expect(qrWrap.getAttribute('data-verify-url')).toContain('/verify/RV-DEMO-A1B2-C3D4');

    expect(screen.getByRole('button', { name: /Download PDF/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Print ticket/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy booking reference/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Verify demo booking/i })).toBeInTheDocument();

    // Verify client PDF byte builder produces valid PDF 1.4 containing required fields
    const pdfBytes = buildDemoTicketPdfBytes(MOCK_BOOKING);
    const pdfText = new TextDecoder().decode(pdfBytes);
    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('DEMO TICKET - NOT VALID FOR TRAVEL');
    expect(pdfText).toContain('RV-DEMO-A1B2-C3D4');
    expect(pdfText).toContain('Meera Kapoor');
  });

  it('verifies demo booking on VerifyDemoTicketPage', async () => {
    vi.spyOn(railwayApi, 'getBookingByReference').mockResolvedValue(MOCK_BOOKING);
    vi.spyOn(railwayApi, 'getBookingPayments').mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={['/verify/RV-DEMO-A1B2-C3D4']}>
        <Routes>
          <Route path="/verify/:ref" element={<VerifyDemoTicketPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Verified Simulated Record')).toBeInTheDocument();
    });
    expect(screen.getByText(/DEMO TICKET — NOT VALID FOR TRAVEL/i)).toBeInTheDocument();
    expect(screen.getByText('Booking: CONFIRMED')).toBeInTheDocument();
  });
});
