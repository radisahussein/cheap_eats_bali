"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Flag, LoaderCircle, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/styles";
import { submitFlag } from "@/lib/actions/flags";
import { REPORT_REASONS, type ReportReason } from "@/lib/constants";
import type { FlagInput } from "@/lib/validations/flag";
import { useSaveToast } from "./use-save-toast";

/** A text button that opens the report form for a place or a review; anyone can report. */
export function ReportButton({
  target,
  label,
  className,
}: {
  target: Pick<FlagInput, "targetType" | "targetId">;
  label: string;
  className?: string;
}) {
  const t = useTranslations("community");
  const { say, fail, toast } = useSaveToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("closed");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const text = note.trim()
        ? `${REPORT_REASONS[reason]}: ${note.trim()}`
        : REPORT_REASONS[reason];
      const result = await submitFlag({ ...target, reason: text });
      if (!result.success) throw new Error(result.error);
      setOpen(false);
      setNote("");
      say(t("reportSent"));
    } catch {
      fail(t("sendFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            className={`inline-flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-text ${className ?? ""}`}
          >
            <Flag aria-hidden="true" className="size-4" />
            {label}
          </button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[1300] bg-black/40 data-[state=open]:animate-[fade-in_var(--dur-base)_var(--ease-out)] data-[state=closed]:animate-[fade-out_var(--dur-fast)_var(--ease-out)_forwards]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-[1300] max-h-[90dvh] w-[calc(100%-32px)] max-w-[440px] -translate-1/2 overflow-y-auto rounded-lg border border-raised-border bg-surface-raised p-5 shadow-2 data-[state=open]:animate-[pop-in_var(--dur-base)_var(--ease-out)] data-[state=closed]:animate-[pop-out_var(--dur-fast)_var(--ease-out)_forwards]">
            <Dialog.Title className="text-lg font-semibold">
              {t("reportTitle")}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {t("reportReason")}
            </Dialog.Description>
            <Dialog.Close
              aria-label={t("reportClose")}
              className="pressable absolute top-3 right-3 flex size-11 items-center justify-center rounded-full text-muted hover:bg-bg"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
            <form onSubmit={send} className="mt-4 flex flex-col gap-5">
              <fieldset>
                <legend className="mb-2 text-sm font-medium">
                  {t("reportReason")}
                </legend>
                {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
                  <label
                    key={key}
                    className="flex min-h-11 items-center gap-3 text-base"
                  >
                    <input
                      type="radio"
                      name="reason"
                      value={key}
                      checked={reason === key}
                      onChange={() => setReason(key)}
                      className="size-5 accent-brand"
                    />
                    {t(`reportReasons.${key}`)}
                  </label>
                ))}
              </fieldset>
              <div>
                <label
                  htmlFor={`note-${target.targetId}`}
                  className="text-sm font-medium"
                >
                  {t("reportNote")}
                </label>
                <textarea
                  id={`note-${target.targetId}`}
                  value={note}
                  maxLength={400}
                  rows={3}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-2 w-full rounded-md border-[1.5px] border-line-strong bg-surface p-3 text-base"
                />
              </div>
              <button
                type="submit"
                aria-busy={busy}
                className={buttonStyles.primary}
              >
                {busy && (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                )}
                {busy ? t("sending") : t("reportSend")}
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {toast}
    </>
  );
}
