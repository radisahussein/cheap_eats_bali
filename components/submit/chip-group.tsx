import type { ReactNode } from "react";
import { FieldNotes } from "./field";

export function ChipGroup({
  id,
  legend,
  required,
  requiredText,
  hint,
  error,
  children,
}: {
  id: string;
  legend: string;
  required?: boolean;
  requiredText?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <fieldset id={id} className="mt-5" aria-describedby={`${id}-note`}>
      <legend className="mb-2 text-sm font-medium">
        {legend}
        {required && (
          <>
            <span aria-hidden="true"> *</span>
            <span className="sr-only"> ({requiredText})</span>
          </>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      <FieldNotes id={id} hint={hint} error={error} />
    </fieldset>
  );
}
