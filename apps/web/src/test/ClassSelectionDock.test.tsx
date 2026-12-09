import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClassSelectionDock } from '../modules/CoachExplorer/ClassSelectionDock';
import { useBookingStore } from '../store/useBookingStore';

describe('ClassSelectionDock', () => {
  it('renders class options from store train metadata', () => {
    useBookingStore.setState({
      selectedClass: 'CC',
      train: {
        id: 'trn-12490',
        trainNumber: '12490',
        name: 'Thar Heritage Express',
        journeyName: 'Dunes of Jaisalmer',
        durationLabel: '2 nights',
        originCode: 'JU',
        originName: 'Jodhpur Jn',
        destinationCode: 'JSM',
        destinationName: 'Jaisalmer',
        departureTime: '17:30',
        arrivalTime: '22:45',
        departureDate: '2027-10-14',
        boardingPlatform: 'PF 01',
        trainType: 'LHB Heritage Luxury',
        coaches: [
          {
            id: 'c3',
            coachNumber: 'C3',
            classCode: 'CC',
            className: 'AC Chair Car',
            displaySubtitle: 'Choose your seat',
            layoutLabel: '76 seats, 2 + 2',
            perkLabel: 'Window or aisle',
            fareInr: 1850,
            fareUnitLabel: 'per guest',
            totalUnits: 76,
            availableUnits: 71,
            trackOffsetX: -24,
            accentHex: '#B8DFF8',
            isIllustrativeLayout: true,
            layoutSourceLabel: 'Illustrative demo layout',
            interiorCameraDefault: { position: [0, 2.35, 0], lookAt: [0, 2.35, -12] },
            berths: [],
          },
        ],
        isIllustrativeLayout: true,
      },
    });

    render(<ClassSelectionDock />);
    expect(screen.getByText('Choose your class')).toBeInTheDocument();
    expect(screen.getByText('Dunes of Jaisalmer · 2 nights')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Choose AC Chair Car/i })).toBeInTheDocument();
  });
});
