import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import { useCanteen } from '../context/CanteenContext';

const HERO_IMAGE = '/src/assets/images/tiu_campus_canteen_hero_1797707654745.jpg';

const SAMPLE_STUDENT_IDS = [
  'TIU/2026/CSE/001',
  'TIU/2026/CSE/014',
  'TIU/2026/IT/022',
  'TIU/2026/ECE/009',
  'TIU/2026/BBA/018',
];

export function LoginView() {
  const {
    authStatus,
    user,
    mustChangePassword,
    loginStudent,
    loginAdmin,
    setupAdmin,
    setStudentPassword,
    logout,
  } = useCanteen();

  const [mode, setMode] = useState<'student' | 'admin'>('student');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Student login state
  const [collegeId, setCollegeId] = useState('');
  const [studentPw, setStudentPw] = useState('');
  const [showStudentPw, setShowStudentPw] = useState(false);

  // First-time password setup state
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);

  // Admin login state
  const [adminUser, setAdminUser] = useState('admin');
  const [adminPw, setAdminPw] = useState('');
  const [showAdminPw, setShowAdminPw] = useState(false);

  // First-run admin setup state
  const [setupUsername, setSetupUsername] = useState('admin');
  const [setupDisplayName, setSetupDisplayName] = useState('Main Canteen Operator');
  const [setupAdminPw, setSetupAdminPw] = useState('');
  const [setupDefaultStudentPw, setSetupDefaultStudentPw] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const needsAdminSetup = authStatus !== null && !authStatus.adminInitialized;
  const needsDefaultPwNotice = authStatus !== null && !authStatus.defaultPasswordConfigured;

  async function handleStudentLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const trimmed = collegeId.trim().toUpperCase();
    if (!trimmed) {
      setError('Enter your Techno India University College ID.');
      return;
    }
    if (!trimmed.startsWith('TIU')) {
      setError('Access restricted to Techno India University students (College ID must start with TIU).');
      return;
    }
    if (!studentPw) {
      setError('Enter your default or personal password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginStudent(trimmed, studentPw);
      setStudentPw('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetPersonalPassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (newPw.length < 8) {
      setError('Your personal password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Za-z]/.test(newPw) || !/[0-9]/.test(newPw)) {
      setError('Include both letters and numbers for account security.');
      return;
    }
    if (newPw !== confirmPw) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await setStudentPassword(newPw);
      setNewPw('');
      setConfirmPw('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save password.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!adminPw) {
      setError('Enter the canteen operator password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginAdmin(adminUser.trim().toLowerCase() || 'admin', adminPw);
      setAdminPw('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid operator credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminSetup(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (setupAdminPw.length < 8 || !/[A-Za-z]/.test(setupAdminPw) || !/[0-9]/.test(setupAdminPw)) {
      setError('Admin password must be at least 8 characters and include letters and numbers.');
      return;
    }
    if (setupDefaultStudentPw.length < 6) {
      setError('Campus default student password must be at least 6 characters.');
      return;
    }
    if (setupAdminPw === setupDefaultStudentPw) {
      setError('Admin password and campus default student password must be different.');
      return;
    }
    setSubmitting(true);
    try {
      await setupAdmin({
        username: setupUsername.trim().toLowerCase() || 'admin',
        displayName: setupDisplayName.trim() || 'Canteen Operator',
        adminPassword: setupAdminPw,
        defaultStudentPassword: setupDefaultStudentPw,
      });
      setSetupAdminPw('');
      setSetupDefaultStudentPw('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete initial setup.');
    } finally {
      setSubmitting(false);
    }
  }

  const pwChecks = {
    length: newPw.length >= 8,
    mixed: /[A-Za-z]/.test(newPw) && /[0-9]/.test(newPw),
    matches: confirmPw.length > 0 && newPw === confirmPw,
  };

  return (
    <div className="min-h-screen bg-background text-ink flex flex-col lg:flex-row">
      {/* Left Brand & Campus Context Panel */}
      <div className="lg:w-[48%] xl:w-[50%] bg-inverse text-on-inverse flex flex-col justify-between p-6 sm:p-10 lg:p-12 gap-8 relative overflow-hidden">
        <div className="flex items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-secondary text-on-secondary flex items-center justify-center shrink-0">
              <Utensils className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap">
                TIU Smart Canteen
              </span>
              <span className="text-xs text-line/80">Techno India University, West Bengal</span>
            </div>
          </div>
          <span className="text-xs font-medium text-tertiary whitespace-nowrap">
            TIU Students &amp; Staff Only
          </span>
        </div>

        <div className="flex flex-col gap-6 relative z-10 max-w-xl">
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-balance">
              Order fresh, book your break slot, skip the canteen rush.
            </h1>
            <p className="text-sm sm:text-base text-line/90 leading-relaxed">
              Verified access keeps queues fair exclusively for Techno India University students and helps canteen operators prepare every break batch on time.
            </p>
          </div>

          <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden border border-white/15 bg-primary">
            {heroImgFailed ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-line/80 bg-primary">
                <Utensils className="w-10 h-10 text-secondary" aria-hidden="true" />
                <span className="text-sm font-semibold">Main Campus Canteen · Sector V, Salt Lake</span>
              </div>
            ) : (
              <img
                src={HERO_IMAGE}
                alt="Techno India University campus canteen counter and sunlit dining hall"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-line/75 relative z-10">
          <span>Verified TIU College ID gate</span>
          <span aria-hidden="true">·</span>
          <span>Live break-slot crowd cap</span>
          <span aria-hidden="true">·</span>
          <span>Real-time token queue</span>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-background">
        <div className="w-full max-w-md flex flex-col gap-6">
          {/* Mandatory First-Login Password Creation Screen */}
          {mustChangePassword && user?.role === 'student' ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-secondary text-xs font-semibold">
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>First-Time Account Activation</span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-ink">
                  Set your personal password
                </h2>
                <p className="text-sm text-ink-2 leading-relaxed">
                  You signed in with the campus default password. Create a private password so only you can place orders under{' '}
                  <span className="font-mono font-semibold text-ink">{user.collegeId}</span>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-2 border border-line flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-ink">{user.name}</span>
                <span className="text-xs text-ink-2 tabular-nums">
                  {user.collegeId} · {user.department} · Batch {user.batch}
                </span>
              </div>

              <form onSubmit={handleSetPersonalPassword} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="new-personal-pw" className="text-xs font-semibold text-ink">
                    New Personal Password
                  </label>
                  <div className="relative">
                    <input
                      id="new-personal-pw"
                      type={showNewPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPw}
                      onChange={(e) => {
                        setNewPw(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="At least 8 characters"
                      className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 pr-10 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      aria-label={showNewPw ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink p-1"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="confirm-personal-pw" className="text-xs font-semibold text-ink">
                    Confirm Personal Password
                  </label>
                  <input
                    id="confirm-personal-pw"
                    type={showNewPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPw}
                    onChange={(e) => {
                      setConfirmPw(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Re-enter your new password"
                    className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <ul className="flex flex-col gap-1.5 text-xs text-ink-2">
                  <li className={`flex items-center gap-2 ${pwChecks.length ? 'text-success font-medium' : ''}`}>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>At least 8 characters long</span>
                  </li>
                  <li className={`flex items-center gap-2 ${pwChecks.mixed ? 'text-success font-medium' : ''}`}>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Includes both letters and numbers</span>
                  </li>
                  <li className={`flex items-center gap-2 ${pwChecks.matches ? 'text-success font-medium' : ''}`}>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Matches confirmation password</span>
                  </li>
                </ul>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-danger/30 bg-red-50 px-3.5 py-2.5 text-xs text-danger"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-secondary text-on-secondary py-3 text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60 min-h-[44px]"
                >
                  {submitting ? 'Saving Password…' : 'Save Password & Enter Canteen'}
                </button>

                <button
                  type="button"
                  onClick={logout}
                  className="w-full rounded-full bg-surface-2 text-ink-2 border border-line py-2.5 text-xs font-semibold hover:text-ink transition-colors"
                >
                  Cancel &amp; Sign Out
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* Role Segmented Switch */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <h2 className="text-2xl font-bold tracking-tight text-ink">
                    {mode === 'student'
                      ? 'Student Portal Sign In'
                      : needsAdminSetup
                      ? 'Initial Canteen Setup'
                      : 'Canteen Staff Sign In'}
                  </h2>
                  <p className="text-sm text-ink-2">
                    {mode === 'student'
                      ? 'Sign in with your Techno India University College ID.'
                      : needsAdminSetup
                      ? 'Create the operator password and campus default student password to activate the portal.'
                      : 'Manage incoming orders, break slots, menu stock, and authorized student IDs.'}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Portal Role"
                  className="grid grid-cols-2 p-1 rounded-xl bg-surface-2 border border-line"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'student'}
                    onClick={() => {
                      setMode('student');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors min-h-[40px] ${
                      mode === 'student'
                        ? 'bg-surface text-primary shadow-sm border border-line'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Student</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'admin'}
                    onClick={() => {
                      setMode('admin');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors min-h-[40px] ${
                      mode === 'admin'
                        ? 'bg-surface text-primary shadow-sm border border-line'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Canteen Admin</span>
                  </button>
                </div>
              </div>

              {/* STUDENT SIGN-IN FORM */}
              {mode === 'student' && (
                <div className="flex flex-col gap-4">
                  {(needsAdminSetup || needsDefaultPwNotice) && (
                    <div className="flex items-start justify-between gap-3 rounded-xl border border-secondary/30 bg-tertiary p-3.5 text-xs text-on-tertiary">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold">Portal activation required</span>
                        <span>
                          Before students can sign in with their default password, the canteen operator must complete first-time setup.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('admin');
                          setError('');
                        }}
                        className="font-semibold underline shrink-0 whitespace-nowrap"
                      >
                        Open Setup
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleStudentLogin} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="student-college-id" className="text-xs font-semibold text-ink">
                        TIU College ID
                      </label>
                      <input
                        id="student-college-id"
                        type="text"
                        autoComplete="username"
                        value={collegeId}
                        onChange={(e) => {
                          setCollegeId(e.target.value.toUpperCase());
                          if (error) setError('');
                        }}
                        placeholder="TIU/2026/CSE/001"
                        className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm font-mono text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="student-password" className="text-xs font-semibold text-ink">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="student-password"
                          type={showStudentPw ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={studentPw}
                          onChange={(e) => {
                            setStudentPw(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder="Default or personal password"
                          className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 pr-10 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <button
                          type="button"
                          onClick={() => setShowStudentPw((v) => !v)}
                          aria-label={showStudentPw ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink p-1"
                        >
                          {showStudentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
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

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-full bg-primary text-on-primary py-3 text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60 min-h-[44px]"
                    >
                      {submitting ? 'Verifying College ID…' : 'Sign In as Student'}
                    </button>
                  </form>

                  <div className="border-t border-line pt-4 flex flex-col gap-2">
                    <span className="text-xs font-semibold text-ink">First time ordering?</span>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Enter your registered TIU College ID and the default password issued by the canteen desk. You will be prompted to set your own private password right away.
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-[11px] text-ink-2">
                      <span className="font-medium text-ink">Registered IDs:</span>
                      {SAMPLE_STUDENT_IDS.map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setCollegeId(id);
                            if (error) setError('');
                          }}
                          className="font-mono hover:text-primary underline underline-offset-2"
                        >
                          {id}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* CANTEEN ADMIN FIRST-TIME SETUP */}
              {mode === 'admin' && needsAdminSetup && (
                <form onSubmit={handleAdminSetup} className="flex flex-col gap-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="setup-admin-user" className="text-xs font-semibold text-ink">
                        Admin Username
                      </label>
                      <input
                        id="setup-admin-user"
                        type="text"
                        value={setupUsername}
                        onChange={(e) => setSetupUsername(e.target.value)}
                        placeholder="admin"
                        className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="setup-admin-name" className="text-xs font-semibold text-ink">
                        Counter / Name
                      </label>
                      <input
                        id="setup-admin-name"
                        type="text"
                        value={setupDisplayName}
                        onChange={(e) => setSetupDisplayName(e.target.value)}
                        placeholder="Main Canteen"
                        className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="setup-admin-pw" className="text-xs font-semibold text-ink">
                      Create Canteen Admin Password
                    </label>
                    <input
                      id="setup-admin-pw"
                      type="password"
                      autoComplete="new-password"
                      value={setupAdminPw}
                      onChange={(e) => {
                        setSetupAdminPw(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Min 8 chars, letters & numbers"
                      className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="setup-default-student-pw" className="text-xs font-semibold text-ink">
                      Set Default Student Password
                    </label>
                    <input
                      id="setup-default-student-pw"
                      type="password"
                      autoComplete="new-password"
                      value={setupDefaultStudentPw}
                      onChange={(e) => {
                        setSetupDefaultStudentPw(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Issued to students for first login (min 6 chars)"
                      className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <span className="text-[11px] text-ink-2">
                      Students use this once to log in, then must create their own personal password.
                    </span>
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

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-full bg-secondary text-on-secondary py-3 text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60 min-h-[44px] mt-1"
                  >
                    {submitting ? 'Activating Portal…' : 'Complete Setup & Open Dashboard'}
                  </button>
                </form>
              )}

              {/* CANTEEN ADMIN SIGN-IN */}
              {mode === 'admin' && !needsAdminSetup && (
                <form onSubmit={handleAdminLogin} className="flex flex-col gap-4">
                  {!authStatus?.envAdminActive && (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="admin-username" className="text-xs font-semibold text-ink">
                        Operator Username
                      </label>
                      <input
                        id="admin-username"
                        type="text"
                        autoComplete="username"
                        value={adminUser}
                        onChange={(e) => {
                          setAdminUser(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="admin"
                        className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="admin-password" className="text-xs font-semibold text-ink">
                      Operator Password
                    </label>
                    <div className="relative">
                      <input
                        id="admin-password"
                        type={showAdminPw ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={adminPw}
                        onChange={(e) => {
                          setAdminPw(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="Enter operator password"
                        className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 pr-10 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPw((v) => !v)}
                        aria-label={showAdminPw ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink p-1"
                      >
                        {showAdminPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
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

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary py-3 text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60 min-h-[44px]"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'Signing In…' : 'Open Canteen Dashboard'}</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
