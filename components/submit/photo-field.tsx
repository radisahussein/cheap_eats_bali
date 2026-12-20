"use client";

import { ImagePlus, RefreshCw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { MAX_PLACE_PHOTOS } from "@/lib/constants";
import { isUploadable, uploadPhoto } from "@/lib/upload-photo";
import type { PlacePhoto } from "@/lib/validations/place";

export interface PhotoItem {
  key: string;
  /** Shows the picture while it uploads. */
  preview: string;
  file: File;
  status: "uploading" | "done" | "failed";
  progress: number;
  photo?: PlacePhoto;
}

/** Photos for the place; each one uploads as soon as it is chosen. Hidden with a note when Cloudinary is not set up. */
export function PhotoField({
  enabled,
  items,
  onChange,
  onInvalid,
}: {
  enabled: boolean;
  items: PhotoItem[];
  onChange: (update: (items: PhotoItem[]) => PhotoItem[]) => void;
  onInvalid: () => void;
}) {
  const t = useTranslations("submit");
  const input = useRef<HTMLInputElement>(null);
  const current = useRef(items);
  current.current = items;
  // Object URLs outlive their tile until revoked.
  useEffect(
    () => () => {
      for (const item of current.current) URL.revokeObjectURL(item.preview);
    },
    [],
  );

  if (!enabled) {
    return <p className="text-sm text-muted">{t("photosUnavailable")}</p>;
  }

  const patch = (key: string, change: Partial<PhotoItem>) =>
    onChange((all) =>
      all.map((item) => (item.key === key ? { ...item, ...change } : item)),
    );

  function start(item: PhotoItem) {
    patch(item.key, { status: "uploading", progress: 0 });
    uploadPhoto(item.file, (progress) => patch(item.key, { progress }))
      .then((photo) => patch(item.key, { status: "done", progress: 1, photo }))
      .catch(() => patch(item.key, { status: "failed" }));
  }

  function add(files: FileList | null) {
    const room = MAX_PLACE_PHOTOS - items.length;
    const chosen = Array.from(files ?? []);
    if (chosen.some((file) => !isUploadable(file))) onInvalid();
    const added = chosen
      .filter(isUploadable)
      .slice(0, room)
      .map<PhotoItem>((file) => ({
        key: crypto.randomUUID(),
        preview: URL.createObjectURL(file),
        file,
        status: "uploading",
        progress: 0,
      }));
    onChange((all) => [...all, ...added]);
    for (const item of added) start(item);
    if (input.current) input.current.value = "";
  }

  function remove(item: PhotoItem) {
    URL.revokeObjectURL(item.preview);
    onChange((all) => all.filter((other) => other.key !== item.key));
  }

  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <li
          key={item.key}
          className="relative size-22 overflow-hidden rounded-md"
        >
          {/* biome-ignore lint/performance/noImgElement: a local preview of a file the person just chose. */}
          <img src={item.preview} alt="" className="size-full object-cover" />
          {item.status === "uploading" && (
            <div
              role="progressbar"
              aria-label={t("photoUploading", { n: index + 1 })}
              aria-valuenow={Math.round(item.progress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="absolute inset-x-0 bottom-0 h-0.5 bg-surface"
            >
              <div
                className="h-full bg-brand"
                style={{ width: `${item.progress * 100}%` }}
              />
            </div>
          )}
          {item.status === "failed" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-danger-tint text-sm font-semibold text-danger">
              {t("photoFailed")}
              <button
                type="button"
                onClick={() => start(item)}
                aria-label={t("retryPhoto", { n: index + 1 })}
                className="flex size-9 items-center justify-center rounded-full"
              >
                <RefreshCw aria-hidden="true" className="size-4" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => remove(item)}
            aria-label={t("removePhoto", { n: index + 1 })}
            className="absolute top-0 right-0 flex size-11 items-start justify-end p-1"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-surface text-text shadow-1">
              <X aria-hidden="true" className="size-4" />
            </span>
          </button>
        </li>
      ))}
      {items.length < MAX_PLACE_PHOTOS && (
        <li>
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="pressable flex size-22 flex-col items-center justify-center gap-1 rounded-md border-[1.5px] border-dashed border-line-strong text-sm text-brand-text"
          >
            <ImagePlus aria-hidden="true" className="size-5" />
            {t("addPhoto")}
          </button>
          <input
            ref={input}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => add(event.target.files)}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
          />
        </li>
      )}
    </ul>
  );
}
