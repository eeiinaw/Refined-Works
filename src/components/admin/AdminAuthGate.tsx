import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const { adminToken, setAdminToken, activeTheme } = useStore();
  const [statusLoading, setStatusLoading] = useState(true);
  const [configuredViaEnv, setConfiguredViaEnv] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const checkStatus = async () => {
    try {
      setStatusLoading(true);
      const res = await fetch('/api/admin/auth/status', {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
      });
      const data = await res.json();
      setConfiguredViaEnv(Boolean(data.configuredViaEnv));
      setClaimed(Boolean(data.claimed));
      if (!data.authenticated && adminToken) {
        setAdminToken(null);
      }
    } catch {
      setError('Unable to reach authentication service.');
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  if (statusLoading) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center text-sm" style={{ color: 'var(--rw-text-muted)' }}>
        Verifying administrator session...
      </div>
    );
  }

  if (adminToken) {
    return <>{children}</>;
  }

  const needsInitialClaim = !configuredViaEnv && !claimed;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (needsInitialClaim && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const endpoint = needsInitialClaim ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      setAdminToken(data.token);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div
        className="rounded-lg border p-8 space-y-6"
        style={{ backgroundColor: 'var(--rw-surface)', borderColor: 'var(--rw-border)' }}
      >
        <div className="space-y-3 text-center">
          <img
            src={activeTheme.logoUrl}
            alt="REFINED WORKS FILM SYSTEMS"
            referrerPolicy="no-referrer"
            className="mx-auto h-10 w-auto object-contain"
          />
          <div className="flex items-center justify-center gap-2 pt-2">
            {needsInitialClaim ? (
              <KeyRound className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
            ) : (
              <Lock className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
            )}
            <h1 className="font-display text-3xl font-semibold">
              {needsInitialClaim ? 'Initialize Admin Password' : 'Administrator Sign In'}
            </h1>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
            {needsInitialClaim
              ? 'First-run setup: create your server-side administrator password (minimum 8 characters). This one-time claim locks automatically once set.'
              : 'Enter your REFINED WORKS FILM SYSTEMS administrator password to manage equipment, bookings, private IC documents, and site settings.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-password" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
              {needsInitialClaim ? 'New Administrator Password' : 'Administrator Password'}
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={needsInitialClaim ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
              style={{ borderColor: 'var(--rw-border)' }}
            />
          </div>

          {needsInitialClaim && (
            <div>
              <label htmlFor="admin-password-confirm" className="mb-1 block text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
                Confirm Password
              </label>
              <input
                id="admin-password-confirm"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
                style={{ borderColor: 'var(--rw-border)' }}
              />
            </div>
          )}

          {error && (
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-md text-sm font-semibold disabled:opacity-60"
            style={{ backgroundColor: 'var(--rw-primary)', color: '#09090B' }}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>
              {submitting
                ? 'Authenticating...'
                : needsInitialClaim
                  ? 'Set Password & Enter Dashboard'
                  : 'Sign In to Admin Dashboard'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
