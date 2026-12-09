import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, Settings, User } from 'lucide-react';
import type {
  BerthPosition,
  CoachClassCode,
  UserProfileDTO,
} from '@railverse/shared';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';

const CLASS_OPTIONS: CoachClassCode[] = ['1A', '2A', '3A', 'SL', 'CC', 'EC'];
const BERTH_OPTIONS: BerthPosition[] = [
  'LOWER',
  'MIDDLE',
  'UPPER',
  'SIDE_LOWER',
  'SIDE_UPPER',
  'WINDOW',
  'AISLE',
  'CABIN',
];

export function UserSettingsPanel({
  profile,
  onUpdated,
}: {
  profile: UserProfileDTO | null;
  onUpdated: (next: UserProfileDTO) => void;
}) {
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [preferredClass, setPreferredClass] = useState<CoachClassCode>(
    profile?.settings.preferredClass ?? '3A'
  );
  const [preferredBerth, setPreferredBerth] = useState<BerthPosition>(
    profile?.settings.preferredBerth ?? 'LOWER'
  );
  const [emailAlerts, setEmailAlerts] = useState(profile?.settings.emailAlerts ?? true);
  const [smsAlerts, setSmsAlerts] = useState(profile?.settings.smsAlerts ?? true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwNotice, setPwNotice] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName);
    setPhone(profile.phone ?? '');
    setPreferredClass(profile.settings.preferredClass);
    setPreferredBerth(profile.settings.preferredBerth);
    setEmailAlerts(profile.settings.emailAlerts);
    setSmsAlerts(profile.settings.smsAlerts);
  }, [profile]);

  if (!profile) {
    return (
      <GlassPanel className="p-6 text-sm text-stone-300">
        Sign in to manage your traveler profile, preferred berth settings, and notification
        preferences.
      </GlassPanel>
    );
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileNotice(null);
    setProfileError(null);
    try {
      const updated = await railwayApi.updateUserProfile({
        fullName,
        phone: phone.trim() ? phone.trim() : undefined,
        preferredClass,
        preferredBerth,
        emailAlerts,
        smsAlerts,
      });
      onUpdated(updated);
      setProfileNotice('Profile & account settings saved.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwNotice(null);
    setPwError(null);
    try {
      await railwayApi.changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setPwNotice('Password updated securely.');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Unable to change password');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <GlassPanel className="space-y-4 p-6 lg:col-span-7">
        <div className="flex items-center gap-2 text-[#E6D38A]">
          <User className="h-4 w-4" />
          <h3 className="text-base font-bold text-white">Profile & Preferences</h3>
        </div>

        <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4 text-xs">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-stone-400">Full Name</span>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-sm text-white outline-none focus:border-[#E6D38A]"
              />
            </label>
            <label className="block">
              <span className="text-stone-400">Mobile Number (10 digits)</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-sm text-white outline-none focus:border-[#E6D38A]"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-stone-400">Default Travel Class</span>
              <select
                value={preferredClass}
                onChange={(e) => setPreferredClass(e.target.value as CoachClassCode)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-sm text-white outline-none focus:border-[#E6D38A]"
              >
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-stone-400">Default Berth Preference</span>
              <select
                value={preferredBerth}
                onChange={(e) => setPreferredBerth(e.target.value as BerthPosition)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-sm text-white outline-none focus:border-[#E6D38A]"
              >
                {BERTH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-stone-200">
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="accent-[#E6D38A]"
              />
              <span>Email booking alerts</span>
            </label>
            <label className="inline-flex items-center gap-2 text-stone-200">
              <input
                type="checkbox"
                checked={smsAlerts}
                onChange={(e) => setSmsAlerts(e.target.checked)}
                className="accent-emerald-400"
              />
              <span>SMS departure reminders</span>
            </label>
          </div>

          {profileError && <p className="text-rose-400">{profileError}</p>}
          {profileNotice && (
            <p className="inline-flex items-center gap-1.5 text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {profileNotice}
            </p>
          )}

          <div>
            <Button type="submit" variant="champagne" disabled={savingProfile}>
              <Settings className="h-3.5 w-3.5" />
              {savingProfile ? 'Saving...' : 'Save Account Settings'}
            </Button>
          </div>
        </form>
      </GlassPanel>

      <GlassPanel className="space-y-4 p-6 lg:col-span-5">
        <div className="flex items-center gap-2 text-emerald-300">
          <KeyRound className="h-4 w-4" />
          <h3 className="text-base font-bold text-white">Security & Password</h3>
        </div>
        <p className="text-xs text-stone-400">
          Signed in as <span className="font-mono text-stone-200">{profile.email}</span> (Role:{' '}
          <strong className="text-[#E6D38A]">{profile.role}</strong>)
        </p>

        <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-3 text-xs">
          <label className="block">
            <span className="text-stone-400">Current Password</span>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-sm text-white outline-none focus:border-[#E6D38A]"
            />
          </label>
          <label className="block">
            <span className="text-stone-400">New Password (min 8 chars)</span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-sm text-white outline-none focus:border-[#E6D38A]"
            />
          </label>
          {pwError && <p className="text-rose-400">{pwError}</p>}
          {pwNotice && <p className="text-emerald-300">{pwNotice}</p>}
          <Button type="submit" variant="emerald" size="sm">
            Update Password
          </Button>
        </form>
      </GlassPanel>
    </div>
  );
}
