import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InteriorExploreHud } from '../modules/TicketConfirmation/InteriorExploreHud';
import { useBookingStore } from '../store/useBookingStore';
import { useCameraStore } from '../store/useCameraStore';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('InteriorExploreHud Floating Action Panel', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    const berth = {
      id: '3a-22-SL',
      code: '22-SL',
      berthNumber: 22,
      row: 3,
      column: 2,
      bayNumber: 3,
      position: 'SIDE_LOWER' as const,
      status: 'AVAILABLE' as const,
      fareInr: 1420,
      localPosition: [0, 1.32, 0.88] as [number, number, number],
      cameraEyePosition: [0, 2.37, 0.2] as [number, number, number],
      cameraLookAt: [0, 2.33, 12] as [number, number, number],
      windowSide: 'SOUTH' as const,
    };

    useBookingStore.setState({
      phase: 'interior',
      selectedClass: '3A',
      selectedBerth: berth,
      passengers: [
        { fullName: 'Aarav Rathore', age: 29, gender: 'M', berthPreference: 'LOWER' },
      ],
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
            interiorCameraDefault: { position: [0, 2.37, 0.2], lookAt: [0, 2.33, 12] },
            berths: [berth],
          },
        ],
      },
    });

    useCameraStore.setState({
      cameraState: 'INTERIOR_CAMERA',
      targetCameraState: 'INTERIOR_CAMERA',
      isTransitioning: false,
    });
  });

  it('displays selected coach, berth, class, berth preference, and navigation actions', () => {
    render(
      <MemoryRouter>
        <InteriorExploreHud />
      </MemoryRouter>
    );

    expect(screen.getByText('Selected coach')).toBeInTheDocument();
    expect(screen.getByText('Coach B1')).toBeInTheDocument();
    expect(screen.getByText('Selected berth')).toBeInTheDocument();
    expect(screen.getByText('22-SL')).toBeInTheDocument();
    expect(screen.getByText('Travel class')).toBeInTheDocument();
    expect(screen.getByText('AC Three Tier (3A)')).toBeInTheDocument();
    expect(screen.getByText('Berth preference')).toBeInTheDocument();
    expect(screen.getByText(/SIDE_LOWER/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue booking/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Return to train overview/i })).toBeInTheDocument();
  });

  it('preserves berth preference and navigates smoothly on Continue booking, and returns to train overview', () => {
    vi.useFakeTimers();
    render(
      <MemoryRouter>
        <InteriorExploreHud />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Continue booking/i }));
    expect(useBookingStore.getState().passengers[0]?.berthPreference).toBe('SIDE_LOWER');
    vi.advanceTimersByTime(250);
    expect(mockNavigate).toHaveBeenCalledWith('/booking/passengers');
    vi.useRealTimers();

    fireEvent.click(screen.getByRole('button', { name: /Return to train overview/i }));
    expect(useBookingStore.getState().phase).toBe('overview');
    expect(useCameraStore.getState().targetCameraState).toBe('TRAIN_OVERVIEW_CAMERA');
  });
});
