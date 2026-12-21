"use client";

import { Ellipsis, type LucideIcon } from "lucide-react";
import { useId } from "react";
import { usePopover } from "@/components/ui/use-popover";
import { Link } from "@/i18n/navigation";

export interface RowAction {
  label: string;
  icon: LucideIcon;
  /** A link to another page; without it the action is a button that calls onPress. */
  href?: string;
  /** A fuller name for screen readers, such as "Edit Warung Made"; it starts with the label. */
  ariaLabel?: string;
  onPress?: () => void;
  disabled?: boolean;
  /** A removal or suspension, drawn in the danger colour. */
  danger?: boolean;
}

const item =
  "flex h-12 w-full items-center gap-3 px-4 text-left text-base font-medium hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0";

/**
 * A row's actions behind one button, so each admin row stays one short block and a removal takes two
 * deliberate presses. Choosing an action closes the panel and puts focus back on its button.
 */
export function RowMenu({
  label,
  actions,
}: {
  label: string;
  actions: RowAction[];
}) {
  const menu = usePopover();
  const panelId = useId();
  function choose(action: RowAction) {
    menu.close();
    menu.trigger.current?.focus();
    action.onPress?.();
  }
  return (
    <div ref={menu.wrapper} className="relative shrink-0">
      <button
        ref={menu.trigger}
        type="button"
        disabled={!menu.ready}
        aria-expanded={menu.open}
        aria-controls={panelId}
        aria-label={label}
        onClick={menu.toggle}
        className="pressable flex size-11 items-center justify-center rounded-full text-muted hover:bg-bg"
      >
        <Ellipsis aria-hidden="true" className="size-5" />
      </button>
      <ul
        id={panelId}
        inert={!menu.open}
        className={`absolute top-full right-0 z-[1200] mt-1 w-56 rounded-lg border border-raised-border bg-surface-raised py-2 shadow-2 ease-(--ease-out) ${
          menu.open
            ? "visible translate-y-0 opacity-100 duration-(--dur-base)"
            : "invisible -translate-y-2 opacity-0 duration-(--dur-fast)"
        } ${menu.instant ? "transition-none" : "transition-[opacity,translate,visibility]"} motion-reduce:translate-y-0 motion-reduce:duration-(--dur-fast)`}
      >
        {actions.map((action) => (
          <li key={action.label}>
            <ActionItem action={action} onChoose={() => choose(action)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActionItem({
  action,
  onChoose,
}: {
  action: RowAction;
  onChoose: () => void;
}) {
  const { icon: Icon, label, href } = action;
  const className = `${item} ${action.danger ? "text-danger" : "text-text [&_svg]:text-muted"}`;
  const content = (
    <>
      <Icon aria-hidden="true" />
      {label}
    </>
  );
  return href ? (
    <Link
      href={href}
      aria-label={action.ariaLabel}
      onClick={onChoose}
      className={className}
    >
      {content}
    </Link>
  ) : (
    <button
      type="button"
      aria-label={action.ariaLabel}
      disabled={action.disabled}
      onClick={onChoose}
      className={className}
    >
      {content}
    </button>
  );
}
