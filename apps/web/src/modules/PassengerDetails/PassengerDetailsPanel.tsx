import { passengerSchema, type BerthPosition, type PassengerInputDTO } from '@railverse/shared';
import { UserCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';

export function PassengerDetailsPanel({
  initialPassenger,
  onSave,
  submitLabel = 'Save Passenger Details',
}: {
  initialPassenger: PassengerInputDTO;
  onSave: (passenger: PassengerInputDTO) => void;
  submitLabel?: string;
}) {
  const [fullName, setFullName] = useState(initialPassenger.fullName);
  const [age, setAge] = useState(String(initialPassenger.age));
  const [gender, setGender] = useState<'M' | 'F' | 'O'>(initialPassenger.gender);
  const [berthPreference, setBerthPreference] = useState<BerthPosition>(
    initialPassenger.berthPreference ?? 'WINDOW'
  );
  const [idProofType, setIdProofType] = useState<'AADHAAR' | 'PASSPORT' | 'PAN'>(
    initialPassenger.idProofType ?? 'AADHAAR'
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = passengerSchema.safeParse({
      fullName,
      age: Number(age),
      gender,
      berthPreference,
      idProofType,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid passenger details');
      return;
    }
    setError(null);
    setSavedNotice(true);
    onSave(parsed.data);
  };

  return (
    <GlassPanel className="p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#E6D38A]" />
            <h3 className="text-base font-bold text-white">Primary Traveler</h3>
          </div>
          {savedNotice && (
            <span className="text-xs font-medium text-emerald-300">Saved ✓</span>
          )}
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="lg:col-span-2">
            <span className="text-xs text-stone-400">Full Name (as per Govt. ID)</span>
            <input
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setSavedNotice(false);
              }}
              placeholder="Full name"
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
            />
          </label>

          <label>
            <span className="text-xs text-stone-400">Age</span>
            <input
              type="number"
              value={age}
              onChange={(e) => {
                setAge(e.target.value);
                setSavedNotice(false);
              }}
              placeholder="Age"
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
            />
          </label>

          <label>
            <span className="text-xs text-stone-400">Gender</span>
            <select
              value={gender}
              onChange={(e) => {
                setGender(e.target.value as 'M' | 'F' | 'O');
                setSavedNotice(false);
              }}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
            >
              <option value="M">Male</option>
              <option value="F">Female</option>
              <option value="O">Other</option>
            </select>
          </label>

          <label>
            <span className="text-xs text-stone-400">Govt. ID Type</span>
            <select
              value={idProofType}
              onChange={(e) => {
                setIdProofType(e.target.value as 'AADHAAR' | 'PASSPORT' | 'PAN');
                setSavedNotice(false);
              }}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
            >
              <option value="AADHAAR">Aadhaar</option>
              <option value="PASSPORT">Passport</option>
              <option value="PAN">PAN Card</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-stone-400">Berth Preference:</span>
            {(['WINDOW', 'AISLE', 'LOWER', 'MIDDLE', 'UPPER', 'SIDE_LOWER', 'CABIN'] as const).map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() => {
                  setBerthPreference(pref);
                  setSavedNotice(false);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  berthPreference === pref
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'border border-white/15 text-stone-400 hover:text-white'
                }`}
              >
                {pref}
              </button>
            ))}
          </div>

          <Button type="submit" variant="champagne">
            {submitLabel}
          </Button>
        </div>
      </form>
    </GlassPanel>
  );
}
