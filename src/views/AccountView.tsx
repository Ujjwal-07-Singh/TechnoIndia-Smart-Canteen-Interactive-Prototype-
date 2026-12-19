import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, LogOut, UserRound } from 'lucide-react';
import { useCanteen } from '../context/CanteenContext';

export function AccountView() {
  const { user, history, setStudentPassword, logout } = useCanteen();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!user || user.role !== 'student') return null;

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError('New password must be at least 8 characters and include letters and numbers.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await setStudentPassword(newPassword, currentPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Verified TIU Identity Card */}
      <section className="bg-inverse text-on-inverse rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-xl bg-surface/15 text-on-inverse flex items-center justify-center shrink-0">
            <UserRound className="w-6 h-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-xl font-bold">{user.name}</h1>
            <p className="text-sm font-mono text-tertiary">{user.collegeId}</p>
            <p className="text-xs text-line/80">
              {user.department} · Batch {user.batch} · Techno India University
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-surface/15 hover:bg-surface/25 text-on-inverse text-xs font-semibold transition-colors min-h-[40px] self-start sm:self-center shrink-0"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </section>

      {/* Change Personal Password */}
      <section
        aria-labelledby="change-password-heading"
        className="bg-surface border border-line rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
          <div>
            <h2 id="change-password-heading" className="text-lg font-bold text-ink">
              Change Personal Password
            </h2>
            <p className="text-xs text-ink-2">
              Keep your TIU College ID account private from other students.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="acct-current-pw" className="text-xs font-semibold text-ink">
              Current Password
            </label>
            <input
              id="acct-current-pw"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (error) setError('');
              }}
              className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="acct-new-pw" className="text-xs font-semibold text-ink">
                New Password
              </label>
              <input
                id="acct-new-pw"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Min 8 chars, letters & numbers"
                className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="acct-confirm-pw" className="text-xs font-semibold text-ink">
                Confirm New Password
              </label>
              <input
                id="acct-confirm-pw"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger/30 bg-red-50 px-3.5 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-success" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60 min-h-[42px]"
            >
              {submitting ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Past Orders Summary */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ink">Your Order History</h2>
          <span className="text-xs text-ink-2 tabular-nums">
            {history.length} completed {history.length === 1 ? 'order' : 'orders'}
          </span>
        </div>

        {history.length === 0 ? (
          <div className="bg-surface-2 border border-line rounded-2xl p-5 text-sm text-ink-2 text-center">
            Your collected canteen orders will appear here.
          </div>
        ) : (
          <ul className="divide-y divide-line bg-surface border border-line rounded-2xl overflow-hidden">
            {history.map((entry) => (
              <li key={entry.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0 flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-ink tabular-nums">
                    #{entry.id} · {entry.date}
                  </span>
                  <span className="text-xs text-ink-2 truncate">
                    {entry.itemsSummary} · {entry.slotTime}
                  </span>
                </div>
                <span className="text-sm font-bold text-primary tabular-nums shrink-0">
                  ₹{entry.total}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
