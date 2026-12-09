import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  BerthDTO,
  BookingDTO,
  CoachClassCode,
  CoachSpecDTO,
  PassengerInputDTO,
  TrainSummaryDTO,
} from '@railverse/shared';
import { useCameraStore } from './useCameraStore';
import { railwayApi } from '../services/railwayApi';

export type EnvironmentPreset = 'dry' | 'countryside' | 'urban' | 'mountain';

export type ExperiencePhase =
  | 'establishing'
  | 'overview'
  | 'classIntro'
  | 'seatPicker'
  | 'diving'
  | 'ticket'
  | 'interior'
  | 'confirmed'
  | 'departure';

interface BookingState {
  phase: ExperiencePhase;
  environmentPreset: EnvironmentPreset;
  activeTrainNumber: string;
  train: TrainSummaryDTO | null;
  isLoadingTrain: boolean;
  trainError: string | null;
  hoveredClass: CoachClassCode | null;
  selectedClass: CoachClassCode;
  hoveredBerth: BerthDTO | null;
  selectedBerth: BerthDTO | null;
  isBerthFocused: boolean;
  postDivePhase: 'interior' | 'ticket';
  passengers: PassengerInputDTO[];
  activeBooking: BookingDTO | null;
  isSubmitting: boolean;

  loadTrain: (trainNumber?: string) => Promise<void>;
  setEnvironmentPreset: (preset: EnvironmentPreset) => void;
  setPhase: (phase: ExperiencePhase) => void;
  setHoveredClass: (code: CoachClassCode | null) => void;
  selectClass: (code: CoachClassCode) => void;
  enterClassSeatPicker: (code: CoachClassCode) => void;
  setHoveredBerth: (berth: BerthDTO | null) => void;
  selectBerthPreference: (berth: BerthDTO) => void;
  clearBerthFocus: () => void;
  exploreSelectedBerthInside: () => void;
  chooseBerth: (berth: BerthDTO) => void;
  setPassengers: (passengers: PassengerInputDTO[]) => void;
  submitAndConfirmBooking: () => Promise<BookingDTO | null>;
  getActiveCoach: () => CoachSpecDTO | null;
}

export const useBookingStore = create<BookingState>()(
  persist(
    (set, get) => ({
  phase: 'establishing',
  environmentPreset: 'dry',
  activeTrainNumber: '12490',
  train: null,
  isLoadingTrain: false,
  trainError: null,
  hoveredClass: null,
  selectedClass: 'CC',
  hoveredBerth: null,
  selectedBerth: null,
  isBerthFocused: false,
  postDivePhase: 'interior',
  passengers: [{ fullName: 'Aarav Rathore', age: 29, gender: 'M', berthPreference: 'WINDOW' }],
  activeBooking: null,
  isSubmitting: false,

  loadTrain: async (trainNumber = '12490') => {
    if (get().train?.trainNumber === trainNumber) return;
    set({ isLoadingTrain: true, trainError: null });
    try {
      const train = await railwayApi.getTrainDetails(trainNumber);
      const prevClass = get().selectedClass;
      const prevBerth = get().selectedBerth;
      const matchingCoach = train.coaches.find((c) => c.classCode === prevClass) ?? train.coaches[0];
      const preservedBerth = prevBerth
        ? matchingCoach?.berths.find((b) => b.id === prevBerth.id) ?? null
        : null;
      const defaultBerth =
        preservedBerth ??
        matchingCoach?.berths.find((b) => b.code === '12A') ??
        matchingCoach?.berths.find((b) => b.status === 'AVAILABLE') ??
        null;
      set({
        activeTrainNumber: train.trainNumber,
        train,
        selectedClass: matchingCoach?.classCode ?? 'CC',
        selectedBerth: defaultBerth,
        isLoadingTrain: false,
      });
    } catch (err) {
      set({
        trainError: err instanceof Error ? err.message : 'Unable to load train',
        isLoadingTrain: false,
      });
    }
  },

  setEnvironmentPreset: (environmentPreset) => set({ environmentPreset }),

  setPhase: (phase) => set({ phase }),

  setHoveredClass: (hoveredClass) => set({ hoveredClass }),

  selectClass: (selectedClass) => set({ selectedClass }),

  enterClassSeatPicker: (code) => {
    const train = get().train;
    const coach = train?.coaches.find((c) => c.classCode === code);
    const preferredMap: Record<string, string> = {
      CC: '12A',
      EC: '10A',
      '1A': 'CabinB-LB1',
      '2A': '13-LB',
      '3A': '17-LB',
      SL: '17-LB',
    };
    const preferred = preferredMap[code];
    const nextBerth =
      coach?.berths.find((b) => b.code === preferred) ??
      coach?.berths.find((b) => b.status === 'AVAILABLE') ??
      null;

    set({
      selectedClass: code,
      hoveredClass: null,
      hoveredBerth: nextBerth,
      selectedBerth: nextBerth,
      isBerthFocused: false,
      phase: 'classIntro',
    });
    useCameraStore.getState().transitionTo('CUTAWAY_CAMERA', `Flying to ${coach?.className ?? code}`);
  },

  setHoveredBerth: (hoveredBerth) => set({ hoveredBerth }),

  selectBerthPreference: (berth) => {
    if (berth.status !== 'AVAILABLE') return;
    set((state) => ({
      selectedBerth: berth,
      hoveredBerth: berth,
      isBerthFocused: true,
      passengers: state.passengers.map((p, idx) =>
        idx === 0 ? { ...p, berthPreference: berth.position } : p
      ),
    }));
    useCameraStore
      .getState()
      .transitionTo('BERTH_CAMERA', `Focusing on ${berth.code}`);
  },

  clearBerthFocus: () => {
    set({ isBerthFocused: false, phase: 'seatPicker' });
    useCameraStore.getState().transitionTo('CUTAWAY_CAMERA', 'Returning to Coach Cutaway');
  },

  exploreSelectedBerthInside: () => {
    const berth = get().selectedBerth;
    const coach = get().getActiveCoach();
    if (!berth) return;
    const targetCam = coach?.classCode === '1A' ? 'CABIN_CAMERA' : 'INTERIOR_CAMERA';
    set({ isBerthFocused: false, postDivePhase: 'interior', phase: 'diving' });
    useCameraStore.getState().transitionTo(targetCam, `Entering Coach ${coach?.coachNumber ?? ''} Doorway`);
  },

  chooseBerth: (berth) => {
    const coach = get().getActiveCoach();
    const targetCam = coach?.classCode === '1A' ? 'CABIN_CAMERA' : 'INTERIOR_CAMERA';
    set((state) => ({
      selectedBerth: berth,
      hoveredBerth: berth,
      isBerthFocused: false,
      postDivePhase: 'ticket',
      phase: 'diving',
      passengers: state.passengers.map((p, idx) =>
        idx === 0 ? { ...p, berthPreference: berth.position } : p
      ),
    }));
    useCameraStore.getState().transitionTo(targetCam, `Entering ${berth.code}`);
  },

  setPassengers: (passengers) => set({ passengers }),

  submitAndConfirmBooking: async () => {
    const { train, selectedBerth, passengers } = get();
    const coach = get().getActiveCoach();
    if (!train || !coach || !selectedBerth) return null;

    set({ isSubmitting: true });
    try {
      const booking = await railwayApi.createBooking({
        trainNumber: train.trainNumber,
        coachNumber: coach.coachNumber,
        preferredBerthCode: selectedBerth.code,
        departureDate: train.departureDate,
        passengers: passengers.map((p, idx) =>
          idx === 0 ? { ...p, berthPreference: selectedBerth.position } : p
        ),
      });
      const intent = await railwayApi.createPaymentIntent(booking.id, 'UPI');
      const verified = await railwayApi.verifyPayment(intent.id);
      set({
        activeBooking: verified.booking,
        phase: 'confirmed',
        isSubmitting: false,
      });
      return verified.booking;
    } catch {
      set({ isSubmitting: false });
      return null;
    }
  },

  getActiveCoach: () => {
    const { train, selectedClass } = get();
    if (!train) return null;
    return train.coaches.find((c) => c.classCode === selectedClass) ?? train.coaches[0] ?? null;
  },
}),
    {
      name: 'railverse-booking-pref',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        environmentPreset: state.environmentPreset,
        activeTrainNumber: state.activeTrainNumber,
        selectedClass: state.selectedClass,
        selectedBerth: state.selectedBerth,
        passengers: state.passengers,
      }),
    }
  )
);
