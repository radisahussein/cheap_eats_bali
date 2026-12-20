import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export const inputStyles =
  "w-full rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-base text-text placeholder:text-placeholder aria-invalid:border-danger";

/** What a control's aria-describedby lists: its hint and its error. A screen reader skips the one that is not shown. */
export const notesOf = (id: string) => `${id}-hint ${id}-error`;

/** A label, then an optional hint, the control, and the error message once there is one. */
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
        {required && <RequiredMark text={requiredText} />}
      </label>
      <FieldHint id={id} hint={hint} />
      {children}
      <FieldError id={id} error={error} />
    </div>
  );
}

export function RequiredMark({ text }: { text?: string }) {
  return (
    <>
      <span aria-hidden="true"> *</span>
      <span className="sr-only"> ({text})</span>
    </>
  );
}

/** Sits between the label and the control, so it is read before answering. */
export function FieldHint({ id, hint }: { id: string; hint?: string }) {
  return hint ? (
    <p id={`${id}-hint`} className="-mt-1 mb-2 text-sm text-muted">
      {hint}
    </p>
  ) : null;
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p
      id={`${id}-error`}
      className="mt-2 flex items-start gap-2 text-sm text-danger"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {error}
    </p>
  ) : null;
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
