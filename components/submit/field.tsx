import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export const inputStyles =
  "w-full rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-base text-text placeholder:text-placeholder aria-invalid:border-danger";

/** A label above its control, an optional hint under it, and the error message once there is one. */
export function Field({
  id,
  label,
  required,
  requiredText,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  requiredText: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-5">
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
        {required && (
          <>
            <span aria-hidden="true"> *</span>
            <span className="sr-only"> ({requiredText})</span>
          </>
        )}
      </label>
      {children}
      <FieldNotes id={id} hint={hint} error={error} />
    </div>
  );
}

/** The hint and error under a control; the control points at them with aria-describedby `${id}-note`. */
export function FieldNotes({
  id,
  hint,
  error,
}: {
  id: string;
  hint?: string;
  error?: string;
}) {
  return (
    <div id={`${id}-note`}>
      {hint && <p className="mt-2 text-sm text-muted">{hint}</p>}
      {error && (
        <p className="mt-2 flex items-start gap-2 text-sm text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

/** How much of a text field's limit is used, in the one format every form shows. */
export function CharCount({ count, max }: { count: number; max: number }) {
  const t = useTranslations("submit");
  return (
    <p className="mt-1 text-right text-sm text-muted tabular">
      {t("charCount", { count, max })}
    </p>
  );
}
