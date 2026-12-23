import { useState } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';
import { WEDDING_DATA } from '../data/wedding';
import { buildWhatsappGiftProofUrl, formatAccountNumberGrouped } from '../utils/invitation';
import { DrawLine, Reveal, RevealHeading } from './Reveal';
import { ScrollTitleButton } from './ScrollTitleButton';
import { BotanicalSprig } from './Ornaments';

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}

export function GiftSection() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, accountNumber: string) => {
    const ok = await copyText(accountNumber);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2200);
    }
  };

  return (
    <section
      id="hadiah"
      aria-labelledby="hadiah-heading"
      className="py-16 lg:py-24 border-t border-[var(--color-hairline)] scroll-mt-16"
    >
      <div className="max-w-5xl mx-auto px-6 sm:px-10">
        <div>
          <Reveal>
            <p className="text-xs text-[var(--color-ink-subtle)] tracking-wide mb-2">
              Tanda Kasih
            </p>
          </Reveal>
          <RevealHeading
            as="h2"
            id="hadiah-heading"
            delayMs={90}
            className="font-serif text-[clamp(1.75rem,3vw,2.35rem)] leading-[1.2] font-normal text-[var(--color-ink)]"
          >
            Doa Restu &amp; Hadiah
          </RevealHeading>
          <Reveal delayMs={160}>
            <p className="mt-3 max-w-2xl text-sm sm:text-[15px] leading-relaxed text-[var(--color-ink-muted)]">
              Doa restu Anda merupakan karunia terindah bagi kami. Namun apabila Anda ingin mengirimkan tanda kasih secara nontunai, detail rekening dapat dilihat di bawah ini.
            </p>
          </Reveal>
        </div>

        <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-10">
        <div
          id="gift-accounts-panel"
          className={`flex-1 ${WEDDING_DATA.giftAccounts.length > 1 ? '' : 'max-w-lg'}`}
        >
          <DrawLine origin="left" delayMs={140} />
          <div
            className={`grid grid-cols-1 ${
              WEDDING_DATA.giftAccounts.length > 1
                ? 'md:grid-cols-2 divide-y md:divide-y-0 md:divide-x'
                : ''
            } divide-[var(--color-hairline)]`}
          >
            {WEDDING_DATA.giftAccounts.map((account, index) => {
              const isCopied = copiedId === account.id;
              return (
                <Reveal
                  key={account.id}
                  delayMs={180 + index * 100}
                  className={`py-7 ${
                    WEDDING_DATA.giftAccounts.length > 1
                      ? index === 0
                        ? 'md:pr-10'
                        : 'md:pl-10'
                      : ''
                  } flex items-center justify-between gap-4`}
                >
                  <div>
                    <p className="text-xs text-[var(--color-ink-subtle)] mb-1">{account.bankName}</p>
                    <p className="text-lg sm:text-xl font-medium tracking-wide text-[var(--color-ink)] tabular-nums">
                      {formatAccountNumberGrouped(account.accountNumber)}
                    </p>
                    <p className="text-sm text-[var(--color-ink-muted)] mt-1">
                      a.n. {account.accountHolder}
                    </p>
                  </div>

                  <div className="flex flex-col items-stretch gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(account.id, account.accountNumber)}
                      aria-label={`Salin nomor rekening ${account.bankName}`}
                      className="inline-flex items-center justify-center gap-1.5 text-xs font-medium px-3.5 py-2 border border-[var(--color-hairline)] hover:border-[var(--color-sage)] text-[var(--color-ink)] rounded-sm transition-all duration-200 active:scale-[0.97] cursor-pointer whitespace-nowrap"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--color-sage)]" aria-hidden="true" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Salin Nomor</span>
                        </>
                      )}
                    </button>

                    <a
                      href={buildWhatsappGiftProofUrl(
                        WEDDING_DATA.giftProofWhatsappNumber,
                        WEDDING_DATA.coupleTitle,
                        account.bankName,
                        account.accountHolder,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Kirim bukti transfer ${account.bankName} via WhatsApp`}
                      className="inline-flex items-center justify-center gap-1.5 text-xs font-medium px-3.5 py-2 bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] text-white rounded-sm transition-all duration-200 active:scale-[0.97] whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Kirim Bukti</span>
                    </a>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <DrawLine origin="left" delayMs={260} />
        </div>
        {WEDDING_DATA.giftAccounts.length === 1 && (
          <BotanicalSprig
            mode="scroll"
            variant="branch"
            flip
            delayMs={260}
            swayDelayMs={1200}
            className="hidden md:block w-36 h-11 shrink-0 mr-4"
          />
        )}
        </div>

        <Reveal delayMs={280} className="mt-10 flex justify-end">
          <ScrollTitleButton targetId="ucapan" label="RSVP & Ucapan" />
        </Reveal>
      </div>
    </section>
  );
}
