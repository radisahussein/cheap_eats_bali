import type { ReactNode } from "react";
import { FieldError, FieldHint, notesOf, RequiredMark } from "./field";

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
    <fieldset id={id} className="mt-5" aria-describedby={notesOf(id)}>
      <legend className="mb-2 text-sm font-medium">
        {legend}
        {required && <RequiredMark text={requiredText} />}
      </legend>
      <FieldHint id={id} hint={hint} />
      <div className="flex flex-wrap gap-2">{children}</div>
      <FieldError id={id} error={error} />
    </fieldset>
  );
}
