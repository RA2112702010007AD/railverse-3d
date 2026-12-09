import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { StepProgressBar } from '../../components/ui/StepProgressBar';
import { useBookingStore } from '../../store/useBookingStore';
import { PassengerDetailsPanel } from './PassengerDetailsPanel';

export function PassengerDetailsPage() {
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

  return (
    <PageShell
      title="Passenger Details"
      subtitle="Enter traveler information for Indian Railways chart preparation."
    >
      <StepProgressBar activeStep="passengers" />

      <div className="space-y-6">
        {train && coach && selectedBerth && (
          <GlassPanel variant="emerald" className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="champagne">#{train.trainNumber} · {train.name}</Badge>
              <span className="text-sm font-semibold text-white">
                {coach.className} ({coach.coachNumber} · {selectedBerth.code})
              </span>
            </div>
            <span className="text-xs text-stone-200">
              {train.originCode} → {train.destinationCode} · {train.departureDate}
            </span>
          </GlassPanel>
        )}

        <PassengerDetailsPanel
          initialPassenger={passengers[0] ?? { fullName: 'Aarav Rathore', age: 29, gender: 'M' }}
          submitLabel="Save & Continue to Summary →"
          onSave={(p) => {
            setPassengers([p]);
            navigate('/booking/review');
          }}
        />

        <div className="flex justify-between">
          <Button variant="glass" onClick={() => navigate(-1)}>
            ← Back to 3D Selection
          </Button>
          <Button variant="champagne" onClick={() => navigate('/booking/review')}>
            Skip to Summary →
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
