import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  Download,
  KeyRound,
  Moon,
  Save,
  Shield,
  Sun,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { authService } from '../services/authService';

export function ProfilePage() {
  useDocumentTitle('Account Profile');
  const { user, isOrganizer, updateProfile } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  if (!user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      await updateProfile({ name: name.trim(), email: email.trim() });
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setPasswordBusy(true);
    try {
      await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      setPasswordError(getErrorMessage(err, 'Failed to update password.'));
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const data = await authService.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'eventhub-account-data.json';
      link.click();
      URL.revokeObjectURL(url);
      showToast('Account data exported as JSON.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to export account data.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Account Profile
      </h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Manage your personal details and quickly jump to your dashboards.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          to="/bookings"
          className="card flex items-center gap-3 p-4 transition hover:border-indigo-300 dark:hover:border-indigo-700"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Ticket className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">My Bookings</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">View tickets &amp; history</p>
          </div>
        </Link>

        {isOrganizer ? (
          <Link
            to="/organizer/dashboard"
            className="card flex items-center gap-3 p-4 transition hover:border-indigo-300 dark:hover:border-indigo-700"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Organizer Dashboard
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Analytics &amp; attendee rosters
              </p>
            </div>
          </Link>
        ) : (
          <Link
            to="/events"
            className="card flex items-center gap-3 p-4 transition hover:border-indigo-300 dark:hover:border-indigo-700"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Explore Events</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Discover upcoming sessions
              </p>
            </div>
          </Link>
        )}
      </div>

      <div className="card mt-8 p-6 sm:p-8">
        <div className="flex items-center gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <UserIcon className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user.name}</h2>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold capitalize text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Shield className="h-3 w-3" />
                {user.role}
              </span>
              <span>Joined {new Date(user.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium">
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={submitting} className="btn-primary">
              <Save className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      <div className="card mt-6 p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Security &amp; Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update your account password using your current credentials.
            </p>
          </div>
        </div>

        {passwordError && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
            {passwordError}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="current-password" className="mb-1.5 block text-sm font-medium">
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium">
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium">
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={passwordBusy} className="btn-secondary">
              <KeyRound className="h-4 w-4" />
              {passwordBusy ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      <div className="card mt-6 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Appearance</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Currently using <strong>{dark ? 'Dark Mode' : 'Light Mode'}</strong>. Switch anytime.
          </p>
        </div>
        <button type="button" onClick={toggleTheme} className="btn-secondary shrink-0">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {dark ? 'Switch to Light' : 'Switch to Dark'}
        </button>
      </div>

      <div className="card mt-6 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Privacy &amp; Data Export
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Download a portable JSON copy of your profile, bookings, reviews, saved events, and
            notifications.
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={handleExportData}
          className="btn-secondary shrink-0"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting...' : 'Download JSON'}
        </button>
      </div>
    </div>
  );
}
