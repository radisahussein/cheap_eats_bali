"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/styles";
import type { AdminPlace } from "@/lib/queries/admin";
import { useModeration } from "./report-queue";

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
  const format = useFormatter();
  const { run, pending, toastView } = useModeration();

  return (
    <>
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
      {places.length === 0 ? (
        <p className="py-6 text-base text-muted">{t("noPlaces")}</p>
      ) : (
        <ul className="mt-2">
          {places.map((place) => {
            const target = { targetType: "place", targetId: place.id } as const;
            const removed = place.status === "removed";
            return (
              <li
                key={place.id}
                className="flex flex-wrap items-center gap-3 border-b border-line py-3"
              >
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-md font-semibold">
                    <Link
                      href={`/places/${place.id}`}
                      className="hover:underline"
                    >
                      {place.name}
                    </Link>
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted tabular">
                    <span
                      className={`rounded-sm px-2 py-0.5 font-medium ${BADGE[place.status]}`}
                    >
                      {t(
                        `status${place.status.charAt(0).toUpperCase()}${place.status.slice(1)}` as "statusActive",
                      )}
                    </span>
                    {place.area} ·{" "}
                    {place.rating === null
                      ? t("noRating")
                      : format.number(place.rating, {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}{" "}
                    ·{" "}
                    {format.dateTime(place.createdAt, { dateStyle: "medium" })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/admin/places/${place.id}`}
                    aria-label={t("editPlace", { name: place.name })}
                    className={buttonStyles.secondary}
                  >
                    {t("edit")}
                  </Link>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(target, removed ? "restore" : "remove")}
                    className={
                      removed ? buttonStyles.secondary : buttonStyles.danger
                    }
                  >
                    {removed ? t("restore") : t("remove")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {toastView}
    </>
  );
}
