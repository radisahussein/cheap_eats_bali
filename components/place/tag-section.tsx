"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ToggleChip } from "@/components/ui/toggle-chip";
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
  const t = useTranslations("placePage");
  const tc = useTranslations("community");
  const text = usePlaceText();
  const { fail, toast } = useSaveToast();
  const [state, setState] = useState<State>({ counts, mine });
  const [editing, setEditing] = useState(false);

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

  const groups = groupTags(state.counts.filter((c) => c.count > 0));
  return (
    <>
      {groups.length > 0 ? (
        groups.map(({ group, tags }) => (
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
        ))
      ) : (
        <p className="mb-3 text-base text-muted">{t("noTags")}</p>
      )}
      {signedIn ? (
        <button
          type="button"
          aria-expanded={editing}
          onClick={() => setEditing(!editing)}
          className={addButton}
        >
          {editing ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <Plus aria-hidden="true" className="size-4" />
          )}
          {editing ? tc("doneTags") : tc("addTag")}
        </button>
      ) : (
        <Link href={signInUrl(placeId)} className={addButton}>
          <Plus aria-hidden="true" className="size-4" />
          {tc("addTag")}
        </Link>
      )}
      {editing && (
        <div className="mt-4 flex flex-col gap-4">
          {Object.entries(PLACE_TAG_GROUPS).map(([group, tags]) => (
            <fieldset key={group}>
              <legend className="mb-2 text-sm font-medium text-muted">
                {text.tagGroup(group as keyof typeof PLACE_TAG_GROUPS)}
              </legend>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <ToggleChip
                    key={tag}
                    pressed={state.mine.includes(tag)}
                    onToggle={() => press(tag)}
                  >
                    {text.tag(tag)}
                  </ToggleChip>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      )}
      {toast}
    </>
  );
}
