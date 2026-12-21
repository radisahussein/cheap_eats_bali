"use client";

import { EyeOff } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useTransition } from "react";
import { buttonStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { Link } from "@/i18n/navigation";
import { moderate } from "@/lib/actions/admin";
import { REPORT_REASONS, type ReportReason } from "@/lib/constants";
import type { ReportItem } from "@/lib/queries/admin";
import type { ModerationInput } from "@/lib/validations/admin";

type Target = Pick<ModerationInput, "targetType" | "targetId">;

/** Runs a moderation action and shows its result as a toast; a removal offers Undo. */
export function useModeration() {
  const t = useTranslations("admin");
  const [pending, start] = useTransition();
  const toast = useToast();

  function run(target: Target, decision: ModerationInput["decision"]) {
    start(async () => {
      const result = await moderate({ ...target, decision }).catch(() => null);
      if (!result?.success) {
        toast.show({ tone: "alert", text: t("failed") });
        return;
      }
      toast.show({
        tone: "status",
        text: t(
          { keep: "kept", remove: "removed", restore: "restored" }[decision],
        ),
        action:
          decision === "remove"
            ? { label: t("undo"), onPress: () => run(target, "restore") }
            : undefined,
      });
    });
  }
  return {
    run,
    pending,
    toastView: toast.view,
  };
}

/** Reports keep their reason in English words (see ReportButton); this shows it in the admin's language, the note as written. */
function useReasonText() {
  const t = useTranslations("community.reportReasons");
  return (stored: string) => {
    const key = (Object.keys(REPORT_REASONS) as ReportReason[]).find(
      (k) =>
        stored === REPORT_REASONS[k] ||
        stored.startsWith(`${REPORT_REASONS[k]}: `),
    );
    return key ? t(key) + stored.slice(REPORT_REASONS[key].length) : stored;
  };
}

export function ReportQueue({ items }: { items: ReportItem[] }) {
  const t = useTranslations("admin");
  const moderation = useModeration();

  // Handling the last report empties the queue, and its toast (with Undo) must outlive the list.
  if (items.length === 0)
    return (
      <>
        <p className="py-6 text-base text-muted">{t("noReports")}</p>
        {moderation.toastView}
      </>
    );
  return (
    <>
      <ul>
        {items.map((item) => (
          <ReportRow
            key={`${item.targetType}-${item.targetId}`}
            item={item}
            moderation={moderation}
          />
        ))}
      </ul>
      {moderation.toastView}
    </>
  );
}

/** One reported place or review: what it is, why people reported it, and the admin's Keep or Remove. */
function ReportRow({
  item,
  moderation: { run, pending },
}: {
  item: ReportItem;
  moderation: ReturnType<typeof useModeration>;
}) {
  const t = useTranslations("admin");
  const target = { targetType: item.targetType, targetId: item.targetId };
  return (
    <li className="border-b border-line py-4">
      <ReportBadges item={item} />
      <ReportDetails item={item} />
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(target, "keep")}
          className={buttonStyles.secondary}
        >
          {t("keep")}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(target, "remove")}
          className={buttonStyles.danger}
        >
          {t("remove")}
        </button>
      </div>
    </li>
  );
}

function ReportBadges({ item }: { item: ReportItem }) {
  const t = useTranslations("admin");
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      <span className="rounded-sm bg-brand-tint px-2 py-0.5 font-medium text-brand-tint-text">
        {item.targetType === "place" ? t("typePlace") : t("typeReview")}
      </span>
      <span className="rounded-sm bg-warning-tint px-2 py-0.5 font-medium text-warning tabular">
        {t("reportCount", { count: item.reports.length })}
      </span>
      {item.hidden && (
        <span className="inline-flex items-center gap-1 text-muted">
          <EyeOff aria-hidden="true" className="size-4" />
          {t("autoHidden")}
        </span>
      )}
    </p>
  );
}

function ReportDetails({ item }: { item: ReportItem }) {
  const t = useTranslations("admin");
  const format = useFormatter();
  const reasonText = useReasonText();
  const names = [
    ...new Set(item.reports.map((r) => r.reporter ?? t("anonymousReporter"))),
  ].join(", ");
  return (
    <>
      <p className="mt-2 text-md font-semibold">
        <Link
          href={`/places/${item.placeId}`}
          className="underline underline-offset-[3px]"
        >
          {item.placeName}
        </Link>
      </p>
      {item.excerpt && (
        <p className="mt-1 max-w-[65ch] text-base">
          <q>{item.excerpt}</q>
        </p>
      )}
      <ul className="mt-1 text-sm text-muted">
        {item.reports.map((r) => (
          <li key={`${r.createdAt.toISOString()}-${r.reason}`}>
            {reasonText(r.reason)}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-sm text-muted tabular">
        {t("reportedBy", { names })} ·{" "}
        {format.dateTime(item.latest, { dateStyle: "medium" })}
      </p>
    </>
  );
}
