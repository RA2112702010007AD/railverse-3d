import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatInr, type FareBreakdownDTO } from '@railverse/shared';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { StepProgressBar } from '../../components/ui/StepProgressBar';
import { railwayApi } from '../../services/railwayApi';
import { useBookingStore } from '../../store/useBookingStore';
import { PassengerDetailsPanel } from '../PassengerDetails/PassengerDetailsPanel';

export function BookingReviewPage() {
  const navigate = useNavigate();
  const train = useBookingStore((s) => s.train);
  const activeTrainNumber = useBookingStore((s) => s.activeTrainNumber);
  const loadTrain = useBookingStore((s) => s.loadTrain);
  const selectedBerth = useBookingStore((s) => s.selectedBerth);
  const passengers = useBookingStore((s) => s.passengers);
  const setPassengers = useBookingStore((s) => s.setPassengers);
  const getActiveCoach = useBookingStore((s) => s.getActiveCoach);

  useEffect(() => {
    if (!train) {
      void loadTrain(activeTrainNumber);
    }
  }, [train, activeTrainNumber, loadTrain]);

  const coach = getActiveCoach();
  const [fare, setFare] = useState<FareBreakdownDTO | null>(null);

  useEffect(() => {
    if (!train || !coach) return;
    void railwayApi.calculateFare(train.trainNumber, coach.classCode, 1).then(setFare);
  }, [train, coach]);

  return (
    <PageShell
      title="Booking Summary"
      subtitle="Verify selected coach, berth allocation, passenger details, and Indian Railways GST fare breakdown."
    >
      <StepProgressBar activeStep="review" />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <GlassPanel className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone="champagne">SELECTED 3D ALLOCATION</Badge>
              <span className="font-mono text-xs text-stone-400">
                {train?.departureDate} · {train?.departureTime}
              </span>
            </div>
            <h2 className="mt-3 text-xl font-bold text-white">
              {train?.name} ({train?.originName} → {train?.destinationName})
            </h2>
            <p className="mt-1 text-sm text-stone-300">
              {coach?.className} · Coach <strong className="text-[#E6D38A]">{coach?.coachNumber}</strong> · Berth/Unit <strong className="text-[#E6D38A]">{selectedBerth?.code}</strong> ({selectedBerth?.position})
            </p>
          </GlassPanel>

          <PassengerDetailsPanel
            initialPassenger={passengers[0] ?? { fullName: 'Aarav Rathore', age: 29, gender: 'M' }}
            onSave={(p) => setPassengers([p])}
          />
        </div>

        <GlassPanel variant="champagne" className="flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <Badge tone="emerald">FARE BREAKDOWN (INR)</Badge>
            <h3 className="mt-3 text-lg font-bold text-white">Order Summary</h3>
            {fare ? (
              <div className="mt-4 space-y-2.5 text-sm text-stone-300">
                <div className="flex justify-between">
                  <span>Base Fare ({coach?.classCode})</span>
                  <span className="font-mono">{formatInr(fare.baseFareInr)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Onboard Catering</span>
                  <span className="font-mono">{formatInr(fare.cateringChargeInr)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (5%)</span>
                  <span className="font-mono">{formatInr(fare.gstInr)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Convenience Fee</span>
                  <span className="font-mono">{formatInr(fare.convenienceFeeInr)}</span>
                </div>
                <div className="mt-3 flex justify-between border-t border-white/15 pt-3 text-base font-bold text-[#E6D38A]">
                  <span>Total Payable</span>
                  <span className="font-mono">{formatInr(fare.totalFareInr)}</span>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-stone-400">Calculating fare...</p>
            )}
          </div>

          <div className="mt-6 space-y-2">
            <Button
              variant="champagne"
              size="lg"
              className="w-full"
              onClick={() => navigate('/booking/payment')}
            >
              Proceed to Payment →
            </Button>
            <Button
              variant="glass"
              className="w-full"
              onClick={() => navigate('/experience/12490')}
            >
              Change Seat in 3D
            </Button>
          </div>
        </GlassPanel>
      </div>
    </PageShell>
  );
}
