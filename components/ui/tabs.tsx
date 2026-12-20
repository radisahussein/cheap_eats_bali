"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";

interface TabSpec {
  id: string;
  label: string;
  count: number;
  content: ReactNode;
}

interface TabListProps {
  tabs: TabSpec[];
  /** The id the tab and panel ids start with. */
  base: string;
  active: string;
  onChoose: (id: string) => void;
}

/** The row of tab buttons: a click or the left and right arrows choose one. */
function TabList({ tabs, base, active, onChoose }: TabListProps) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    onChoose(tabs[next].id);
    buttons.current[next]?.focus();
  }

  return (
    // An inset line, not a border, so the scroll box does not clip the active tab's underline.
    <div
      role="tablist"
      className="flex overflow-x-auto shadow-[inset_0_-1px_0_var(--line)]"
    >
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          ref={(node) => {
            buttons.current[index] = node;
          }}
          id={`${base}-tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          aria-controls={`${base}-panel-${tab.id}`}
          tabIndex={active === tab.id ? 0 : -1}
          onClick={() => onChoose(tab.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
          className={`h-12 shrink-0 border-b-2 px-3 text-base font-medium whitespace-nowrap tabular lg:px-4 ${
            active === tab.id
              ? "border-brand text-text"
              : "border-transparent text-muted hover:text-text"
          }`}
        >
          {tab.label} <span className="text-muted">({tab.count})</span>
        </button>
      ))}
    </div>
  );
}

/** Instant tabs with the arrow-key pattern; every panel is rendered by the server and only hidden here. */
export function Tabs({
  tabs,
  initial = tabs[0].id,
}: {
  tabs: TabSpec[];
  initial?: string;
}) {
  const base = useId();
  const [active, setActive] = useState(initial);

  return (
    <div>
      <TabList tabs={tabs} base={base} active={active} onChoose={setActive} />
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${base}-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`${base}-tab-${tab.id}`}
          hidden={active !== tab.id}
          className="pt-4"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
