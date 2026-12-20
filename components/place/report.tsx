"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Flag, LoaderCircle, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles, dialogStyles } from "@/components/ui/styles";
import { submitFlag } from "@/lib/actions/flags";
import { REPORT_REASONS, type ReportReason } from "@/lib/constants";
import type { FlagInput } from "@/lib/validations/flag";
import { useSaveToast } from "./use-save-toast";

type Target = Pick<FlagInput, "targetType" | "targetId">;

/** The report form's state. No reason is chosen at first, so a hurried Send cannot file the wrong one; a sent report clears it. */
function useReport(target: Target) {
  const t = useTranslations("community");
  const { say, fail, toast } = useSaveToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !reason) return;
    setBusy(true);
    try {
      const text = note.trim()
        ? `${REPORT_REASONS[reason]}: ${note.trim()}`
        : REPORT_REASONS[reason];
      const result = await submitFlag({ ...target, reason: text });
      if (!result.success) throw new Error(result.error);
      setOpen(false);
      setReason(null);
      setNote("");
      say(t("reportSent"));
    } catch {
      fail(t("sendFailed"));
    } finally {
      setBusy(false);
    }
  }

  return { open, setOpen, reason, setReason, note, setNote, busy, send, toast };
}

type Report = ReturnType<typeof useReport>;

/** A text button that opens the report form for a place or a review; anyone can report. */
export function ReportButton({
  target,
  label,
  className,
}: {
  target: Target;
  label: string;
  className?: string;
}) {
  const t = useTranslations("community");
  const report = useReport(target);
  return (
    <>
      <Dialog.Root open={report.open} onOpenChange={report.setOpen}>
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
          <Dialog.Overlay className={dialogStyles.overlay} />
          <Dialog.Content className={dialogStyles.panel}>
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
            <ReportForm report={report} noteId={`note-${target.targetId}`} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {report.toast}
    </>
  );
}

function ReportForm({ report, noteId }: { report: Report; noteId: string }) {
  const t = useTranslations("community");
  return (
    <form onSubmit={report.send} className="mt-4 flex flex-col gap-5">
      <ReasonField chosen={report.reason} onChoose={report.setReason} />
      <div>
        <label htmlFor={noteId} className="text-sm font-medium">
          {t("reportNote")}
        </label>
        <textarea
          id={noteId}
          value={report.note}
          maxLength={400}
          rows={3}
          onChange={(e) => report.setNote(e.target.value)}
          className="mt-2 w-full rounded-md border-[1.5px] border-line-strong bg-surface p-3 text-base"
        />
      </div>
      <button
        type="submit"
        disabled={!report.reason}
        aria-busy={report.busy}
        className={buttonStyles.primary}
      >
        {report.busy && (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        )}
        {report.busy ? t("sending") : t("reportSend")}
      </button>
    </form>
  );
}

function ReasonField({
  chosen,
  onChoose,
}: {
  chosen: ReportReason | null;
  onChoose: (reason: ReportReason) => void;
}) {
  const t = useTranslations("community");
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{t("reportReason")}</legend>
      {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
        <label key={key} className="flex min-h-11 items-center gap-3 text-base">
          <input
            type="radio"
            name="reason"
            value={key}
            checked={chosen === key}
            onChange={() => onChoose(key)}
            className="size-5 accent-brand"
          />
          {t(`reportReasons.${key}`)}
        </label>
      ))}
    </fieldset>
  );
}
