"use client";

import { Check, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ToggleChip } from "@/components/ui/toggle-chip";
import { Link } from "@/i18n/navigation";
import { toggleTag } from "@/lib/actions/tags";
import { PLACE_TAG_GROUPS, type PlaceTag } from "@/lib/constants";
import { groupTags, type TagCount } from "@/lib/place-tags";
import { usePlaceText } from "./use-place-text";
import { signInUrl, useSaveToast } from "./use-save-toast";

interface State {
  counts: TagCount[];
  mine: PlaceTag[];
}

const addButton =
  "pressable inline-flex h-10 items-center gap-1.5 rounded-full border-[1.5px] border-line-strong px-4 text-base font-medium text-brand-text hover:bg-brand-tint";

/** The person's tags and the place's counts, switched at once and put back with a toast if the server says no. */
function useTagVotes(placeId: string, start: State) {
  // The open editor keeps its Done button at the bottom of the screen, so this toast shows at the top.
  const { fail, toast } = useSaveToast("top");
  const [state, setState] = useState(start);

  async function press(tag: PlaceTag) {
    const before = state;
    const on = !before.mine.includes(tag);
    const current = before.counts.find((c) => c.tag === tag)?.count ?? 0;
    const others = before.counts.filter((c) => c.tag !== tag);
    setState({
      counts: [...others, { tag, count: current + (on ? 1 : -1) }],
      mine: on ? [...before.mine, tag] : before.mine.filter((x) => x !== tag),
    });
    try {
      const result = await toggleTag({ placeId, tag });
      if (!result.success) throw new Error(result.error);
    } catch {
      setState(before);
      fail();
    }
  }
  return { ...state, press, toast };
}

/** The place's tags by group, and for signed-in people a panel of every tag to switch on or off. */
export function TagSection({
  placeId,
  counts,
  mine,
  signedIn,
}: {
  placeId: string;
  counts: TagCount[];
  mine: PlaceTag[];
  signedIn: boolean;
}) {
  const tc = useTranslations("community");
  const votes = useTagVotes(placeId, { counts, mine });
  const [editing, setEditing] = useState(false);
  const add = useRef<HTMLButtonElement>(null);

  function done() {
    flushSync(() => setEditing(false));
    add.current?.focus();
  }

  return (
    <>
      <TagList counts={votes.counts} />
      {!signedIn && (
        <Link href={signInUrl(placeId)} className={addButton}>
          <Plus aria-hidden="true" className="size-4" />
          {tc("addTag")}
        </Link>
      )}
      {signedIn && !editing && (
        <button
          ref={add}
          type="button"
          onClick={() => setEditing(true)}
          className={addButton}
        >
          <Plus aria-hidden="true" className="size-4" />
          {tc("addTag")}
        </button>
      )}
      {editing && (
        <TagEditor mine={votes.mine} onPress={votes.press} onDone={done} />
      )}
      {votes.toast}
    </>
  );
}

function TagList({ counts }: { counts: TagCount[] }) {
  const t = useTranslations("placePage");
  const text = usePlaceText();
  const groups = groupTags(counts.filter((c) => c.count > 0));
  if (groups.length === 0)
    return <p className="mb-3 text-base text-muted">{t("noTags")}</p>;
  return groups.map(({ group, tags }) => (
    <div key={group} className="mb-3">
      <h3 className="mb-2 text-sm font-medium text-muted">
        {text.tagGroup(group)}
      </h3>
      <ul className="flex flex-wrap gap-2">
        {tags.map(({ tag, count }) => (
          <li
            key={tag}
            className="flex h-7 items-center gap-1.5 rounded-full border border-line bg-bg px-3 text-sm"
          >
            {text.tag(tag)}
            <span className="text-muted tabular">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  ));
}

/**
 * Every tag to switch on or off. Done sits under the toggles and sticks to the bottom of the screen while they
 * scroll past, so it is in reach wherever the person stops; the wrapper keeps it from sticking past the editor.
 */
function TagEditor({
  mine,
  onPress,
  onDone,
}: {
  mine: PlaceTag[];
  onPress: (tag: PlaceTag) => void;
  onDone: () => void;
}) {
  const tc = useTranslations("community");
  const text = usePlaceText();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.querySelector("button")?.focus();
  }, []);
  return (
    <div ref={panel} className="flex flex-col gap-4">
      {Object.entries(PLACE_TAG_GROUPS).map(([group, tags]) => (
        <fieldset key={group}>
          <legend className="mb-2 text-sm font-medium text-muted">
            {text.tagGroup(group as keyof typeof PLACE_TAG_GROUPS)}
          </legend>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <ToggleChip
                key={tag}
                pressed={mine.includes(tag)}
                onToggle={() => onPress(tag)}
              >
                {text.tag(tag)}
              </ToggleChip>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="sticky bottom-0 -mx-4 border-t border-line bg-bg px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:mx-0 lg:px-0">
        <button type="button" onClick={onDone} className={addButton}>
          <Check aria-hidden="true" className="size-4" />
          {tc("doneTags")}
        </button>
      </div>
    </div>
  );
}
