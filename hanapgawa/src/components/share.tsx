"use client";

import { useEffect, useState } from "react";
import { fetchJson } from "@/lib/client";
import { Card } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { IconCheck, IconSend } from "@/components/icons";

/**
 * Share a link the way people in the Philippines actually share: the phone's
 * own share sheet first (it already lists Messenger, Viber and Facebook),
 * then explicit buttons for desktop and for browsers without one.
 */
export function ShareButtons({ url, text, compact = false }: { url: string; text: string; compact?: boolean }) {
  const t = useT();
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [copied, setCopied] = useState(false);

  // Detected after mount: the server cannot know, and guessing would cause a
  // hydration mismatch.
  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  async function nativeShare() {
    try {
      await navigator.share({ text, url });
    } catch {
      // Cancelled by the user — nothing to do.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement("textarea");
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const withText = `${text} ${url}`;
  const btn = "inline-flex min-h-10 items-center justify-center rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-stone-50";

  return (
    <div className="space-y-2">
      {!compact && (
        <div className="flex items-center gap-2 rounded-xl bg-stone-50 p-2">
          <input
            readOnly
            value={url}
            aria-label={t("Ang link mo", "Your link")}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 bg-transparent px-2 text-sm text-gray-700 outline-none"
          />
          <button onClick={copy} className="shrink-0 rounded-lg bg-brand-700 px-3 py-2 text-sm font-bold text-white">
            {copied ? t("Nakopya!", "Copied!") : t("Kopyahin", "Copy")}
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {canNativeShare && (
          <button onClick={nativeShare} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white">
            <IconSend size={15} /> {t("Ibahagi", "Share")}
          </button>
        )}
        <a className={btn} target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}>
          Facebook
        </a>
        <a className={btn} href={`viber://forward?text=${encodeURIComponent(withText)}`}>Viber</a>
        <a className={btn} href={`sms:?&body=${encodeURIComponent(withText)}`}>SMS</a>
        {compact && (
          <button onClick={copy} className={btn}>
            {copied ? <><IconCheck size={14} />&nbsp;{t("Nakopya", "Copied")}</> : t("Kopyahin ang link", "Copy link")}
          </button>
        )}
      </div>
    </div>
  );
}

interface ShareInfo {
  url: string;
  code: string;
  isProvider: boolean;
  services: string[];
  referrals: { signups: number; completed: number };
}

/**
 * "Dalhin ang suki mo" — the provider's personal link. The strongest growth
 * loop this market has: every household a provider already serves for cash
 * is a client the platform never has to buy (docs/GROWTH.md, loop A).
 */
export function ProviderShareCard({ firstName }: { firstName: string }) {
  const t = useT();
  const [info, setInfo] = useState<ShareInfo | null>(null);

  useEffect(() => {
    fetchJson<ShareInfo>("/api/me/share").then(setInfo).catch(() => {});
  }, []);

  if (!info) return null;
  const services = info.services.slice(0, 3).join(", ");
  const text = t(
    `Pwede mo na akong i-book sa HanapGawa${services ? ` para sa ${services}` : ""}. Naka-hold ang bayad hanggang matapos ang trabaho — protektado tayong dalawa. — ${firstName}`,
    `You can now book me on HanapGawa${services ? ` for ${services}` : ""}. Payment is held until the job is done, so we are both protected. — ${firstName}`,
  );

  return (
    <section id="share">
      <Card>
        <h2 className="font-bold">{t("Dalhin ang mga suki mo", "Bring your regular clients")}</h2>
        <p className="mt-1 text-sm text-gray-600">
          {t(
            "Ibahagi ang link mo sa mga kliyente mo ngayon. Diretso silang makakapag-book sa'yo.",
            "Share your link with the clients you already have. They can book you directly.",
          )}
        </p>
        <ul className="mt-3 space-y-1.5 text-sm text-gray-700">
          <li className="flex gap-2"><span className="text-brand-700"><IconCheck size={16} /></span>{t("Sigurado ang bayad — naka-hold na bago ka magsimula.", "Guaranteed pay — it is held before you start.")}</li>
          <li className="flex gap-2"><span className="text-brand-700"><IconCheck size={16} /></span>{t("Bawat trabaho, pasok sa Patunay ng Kita mo — record ng kita na pwede mong ipakita sa bangko o landlord.", "Every job adds to your Patunay ng Kita — a verifiable income record you can show a bank or landlord.")}</li>
          <li className="flex gap-2"><span className="text-brand-700"><IconCheck size={16} /></span>{t("Bumababa ang fee habang tumatagal kayo — hanggang 4 points na bawas.", "The fee drops the longer you work together — up to 4 points off.")}</li>
        </ul>
        <div className="mt-4">
          <ShareButtons url={info.url} text={text} />
        </div>
        <p className="mt-3 text-xs text-gray-500">
          {info.referrals.signups === 0
            ? t("Wala pang nag-sign up gamit ang link mo.", "Nobody has signed up with your link yet.")
            : t(
                `${info.referrals.signups} ang nag-sign up gamit ang link mo · ${info.referrals.completed} ang may natapos nang trabaho.`,
                `${info.referrals.signups} signed up with your link · ${info.referrals.completed} have had a job completed.`,
              )}
        </p>
      </Card>
    </section>
  );
}
