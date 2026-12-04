import React, { useState } from 'react';
import { Check, Copy, Landmark } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function PaymentInfoCard() {
  const { siteConfig } = useStore();
  const bank = siteConfig.bankSettings;
  const [copied, setCopied] = useState(false);

  const hasBankAccount = Boolean(bank.accountNumber.trim());

  const handleCopy = async () => {
    if (!hasBankAccount) return;
    try {
      await navigator.clipboard.writeText(bank.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="rw-surface-sheen rounded-lg border p-6 space-y-4"
      style={{
        backgroundColor: 'var(--rw-surface)',
        borderColor: 'var(--rw-border)',
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Landmark className="h-5 w-5" style={{ color: 'var(--rw-primary)' }} />
          <h3 className="text-base font-semibold">Manual Bank Transfer Information</h3>
        </div>
        <span className="text-xs font-medium" style={{ color: 'var(--rw-text-muted)' }}>
          Admin Verified
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 text-sm">
        <div>
          <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Bank Name</p>
          <p className="mt-1 font-medium">
            {bank.bankName || 'Pending admin configuration'}
          </p>
        </div>
        <div>
          <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Account Holder</p>
          <p className="mt-1 font-medium">
            {bank.accountHolder || 'Pending admin configuration'}
          </p>
        </div>
        <div>
          <p className="text-xs" style={{ color: 'var(--rw-text-muted)' }}>Account Number</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono-tabular font-semibold" style={{ color: 'var(--rw-primary)' }}>
              {bank.accountNumber || 'Not yet set'}
            </span>
            {hasBankAccount && (
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy account number"
                className="inline-flex h-8 items-center gap-1 rounded border px-2.5 text-xs font-medium transition-colors"
                style={{ borderColor: 'var(--rw-border)' }}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs leading-relaxed" style={{ color: 'var(--rw-text-muted)' }}>
        {bank.paymentInstructions}
      </p>
    </div>
  );
}
