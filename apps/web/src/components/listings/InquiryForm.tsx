"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { api, ApiClientError } from "@/lib/api";
import { useI18n } from "@/i18n/client";
import { trackEvent } from "@/lib/analytics";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Alert, Button, inputClass } from "@/components/ui/form";

export function InquiryForm({ listingId }: { listingId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sharePhone, setSharePhone] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [showSent, setShowSent] = useState(true);

  if (sent)
    return (
      <>
        <Alert kind="success">{t.inquiry.sent}</Alert>
        {showSent && <AlertPopup kind="success" onClose={() => setShowSent(false)}>{t.inquiry.sent}</AlertPopup>}
      </>
    );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-semibold shadow-card transition-colors hover:bg-surface"
      >
        <Send className="size-4" aria-hidden /> {t.inquiry.open}
      </button>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setSending(true);
        setError(undefined);
        try {
          await api(`/listings/${listingId}/inquiries`, { method: "POST", json: { message, shareMyPhone: sharePhone } });
          trackEvent("inquiry_sent", { listing_id: listingId });
          setSent(true);
        } catch (err) {
          setError(err instanceof ApiClientError ? (Object.values(err.fieldErrors)[0]?.[0] ?? err.message) : t.common.networkError);
        } finally {
          setSending(false);
        }
      }}
    >
      <label htmlFor="inquiry" className="text-sm font-semibold">
        {t.inquiry.title}
      </label>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
      <textarea
        id="inquiry"
        rows={4}
        maxLength={1000}
        required
        minLength={10}
        autoFocus
        className={inputClass}
        placeholder={t.inquiry.placeholder}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <label className="flex items-start gap-2 text-xs text-muted">
        <input type="checkbox" checked={sharePhone} onChange={(e) => setSharePhone(e.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
        {t.inquiry.sharePhone}
      </label>
      <div className="flex gap-2">
        <Button type="submit" loading={sending} className="flex-1">
          {t.inquiry.send}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
          {t.inquiry.cancel}
        </Button>
      </div>
    </form>
  );
}
