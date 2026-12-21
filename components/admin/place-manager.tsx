"use client";

import { Pencil, RotateCcw, Search, Star, Trash2 } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AdminPlace } from "@/lib/queries/admin";
import { useModeration } from "./report-queue";
import { RowMenu } from "./row-menu";

const BADGE = {
  active: "bg-success-tint text-success",
  flagged: "bg-warning-tint text-warning",
  removed: "bg-danger-tint text-danger",
} as const;

export function PlaceManager({
  places,
  query,
}: {
  places: AdminPlace[];
  query: string;
}) {
  const t = useTranslations("admin");
  const moderation = useModeration();
  return (
    <>
      <PlaceSearch query={query} />
      {places.length === 0 ? (
        <p className="py-6 text-base text-muted">{t("noPlaces")}</p>
      ) : (
        <ul className="mt-2">
          {places.map((place) => (
            <PlaceRow key={place.id} place={place} moderation={moderation} />
          ))}
        </ul>
      )}
      {moderation.toastView}
    </>
  );
}

function PlaceSearch({ query }: { query: string }) {
  const t = useTranslations("admin");
  return (
    <form className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-3.5 left-3 size-5 text-muted"
      />
      <input
        type="search"
        name="q"
        defaultValue={query}
        aria-label={t("searchPlaces")}
        placeholder={t("searchPlaces")}
        enterKeyHint="search"
        className="h-12 w-full rounded-md border-[1.5px] border-line-strong bg-surface pr-3 pl-10 text-base"
      />
    </form>
  );
}

function PlaceRow({
  place,
  moderation: { run, pending },
}: {
  place: AdminPlace;
  moderation: ReturnType<typeof useModeration>;
}) {
  const t = useTranslations("admin");
  const target = { targetType: "place", targetId: place.id } as const;
  const removed = place.status === "removed";
  return (
    <li className="flex items-center gap-3 border-b border-line py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-md font-semibold">
          <Link href={`/places/${place.id}`} className="hover:underline">
            {place.name}
          </Link>
        </p>
        <PlaceFacts place={place} />
      </div>
      <RowMenu
        label={t("actionsFor", { name: place.name })}
        actions={[
          {
            label: t("edit"),
            icon: Pencil,
            href: `/admin/places/${place.id}`,
            ariaLabel: t("editPlace", { name: place.name }),
          },
          removed
            ? {
                label: t("restore"),
                icon: RotateCcw,
                onPress: () => run(target, "restore"),
                disabled: pending,
              }
            : {
                label: t("remove"),
                icon: Trash2,
                onPress: () => run(target, "remove"),
                disabled: pending,
                danger: true,
              },
        ]}
      />
    </li>
  );
}

function PlaceFacts({ place }: { place: AdminPlace }) {
  const t = useTranslations("admin");
  const format = useFormatter();
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted tabular">
      <span
        className={`rounded-sm px-2 py-0.5 font-medium ${BADGE[place.status]}`}
      >
        {t(
          `status${place.status.charAt(0).toUpperCase()}${place.status.slice(1)}` as "statusActive",
        )}
      </span>
      {place.area} ·{" "}
      {place.rating === null ? (
        t("noRating")
      ) : (
        <span className="inline-flex items-center gap-1">
          <Star aria-hidden="true" className="size-3.5 fill-star text-star" />
          {format.number(place.rating, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })}
        </span>
      )}{" "}
      · {format.dateTime(place.createdAt, { dateStyle: "medium" })}
    </p>
  );
}
