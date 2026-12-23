import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { buildPersonalizedInviteUrl } from '../utils/invitation';

interface ShareDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ShareDialog({ open, onClose }: ShareDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [guestInput, setGuestInput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const inviteUrl = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.href : 'https://undangan.example/';
    return buildPersonalizedInviteUrl(base, guestInput);
  }, [guestInput]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = inviteUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
    }
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      aria-labelledby="share-dialog-title"
      className="backdrop:bg-black/50 bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm p-6 sm:p-8 max-w-md w-[calc(100%-2rem)] m-auto text-[var(--color-ink)]"
    >
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 id="share-dialog-title" className="font-serif text-2xl font-normal">
            Buat Tautan Tamu
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)] mt-1">
            Ketik nama tamu agar tampil otomatis pada sampul undangan.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog bagikan"
          className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label
            htmlFor="share-guest-name"
            className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
          >
            Nama Tamu Undangan
          </label>
          <input
            id="share-guest-name"
            type="text"
            value={guestInput}
            onChange={(e) => {
              setGuestInput(e.target.value);
              setCopied(false);
            }}
            placeholder="Contoh: Keluarga Bapak Hendra"
            maxLength={80}
            className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] focus:border-[var(--color-sage)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="share-generated-url"
            className="block text-xs font-medium text-[var(--color-ink-subtle)] mb-1.5"
          >
            Tautan Khusus
          </label>
          <input
            id="share-generated-url"
            type="text"
            readOnly
            value={inviteUrl}
            className="w-full px-3.5 py-2 text-xs bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink-muted)]"
          />
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full inline-flex items-center justify-center gap-2 bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] text-white px-5 py-2.5 text-sm font-medium rounded-sm transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Tautan Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" aria-hidden="true" />
              <span>Salin Tautan Undangan</span>
            </>
          )}
        </button>
      </div>
    </dialog>
  );
}
