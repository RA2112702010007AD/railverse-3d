import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SeatTooltipOverlay } from '../modules/BerthSelection/SeatTooltipOverlay';
import { useBookingStore } from '../store/useBookingStore';

describe('BerthSelection Floating Selection Card', () => {
  it('displays selected berth identifier, coach, berth type, preference disclaimer, and all 4 actions', () => {
    const berth = {
      id: '3a-17-LB',
      code: '17-LB',
      berthNumber: 17,
      row: 3,
      column: 0,
      bayNumber: 3,
      position: 'LOWER' as const,
      status: 'AVAILABLE' as const,
      fareInr: 1420,
      localPosition: [0, 1.32, -0.68] as [number, number, number],
      cameraEyePosition: [0, 2.37, -0.2] as [number, number, number],
      cameraLookAt: [0, 2.33, -12] as [number, number, number],
      windowSide: 'NORTH' as const,
    };

    useBookingStore.setState({
      selectedClass: '3A',
      isBerthFocused: true,
      selectedBerth: berth,
      hoveredBerth: berth,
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
            displaySubtitle: 'Choose your 3A berth',
            layoutLabel: '64 berths',
            perkLabel: 'Ladders & reading lights',
            fareInr: 1420,
            fareUnitLabel: 'per guest',
            totalUnits: 64,
            availableUnits: 58,
            trackOffsetX: 0,
            accentHex: '#38BDF8',
            isIllustrativeLayout: true,
            layoutSourceLabel: 'Illustrative demo layout',
            interiorCameraDefault: { position: [0, 2.37, -0.2], lookAt: [0, 2.33, -12] },
            berths: [berth],
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <SeatTooltipOverlay />
      </MemoryRouter>
    );

    expect(screen.getByText('Selected Berth Preference')).toBeInTheDocument();
    expect(screen.getByText('17-LB')).toBeInTheDocument();
    expect(screen.getByText(/Coach B1 · AC Three Tier/i)).toBeInTheDocument();
    expect(screen.getByText(/not a live Indian Railways reservation/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explore inside/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Change berth preference/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Return to coaches/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue booking/i })).toBeInTheDocument();
  });
});
