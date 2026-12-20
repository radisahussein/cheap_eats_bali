"use client";

import { ImagePlus, RefreshCw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { MAX_PHOTOS } from "@/lib/constants";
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

/** The chosen photos' uploads: each starts as soon as it is chosen, and a failed one can start again. */
function useUploads({
  items,
  onChange,
  onInvalid,
}: {
  items: PhotoItem[];
  onChange: (update: (items: PhotoItem[]) => PhotoItem[]) => void;
  onInvalid: () => void;
}) {
  const current = useRef(items);
  current.current = items;
  // Object URLs outlive their tile until revoked.
  useEffect(
    () => () => {
      for (const item of current.current) URL.revokeObjectURL(item.preview);
    },
    [],
  );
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
  function add(files: File[]) {
    if (files.some((file) => !isUploadable(file))) onInvalid();
    const added = files
      .filter(isUploadable)
      .slice(0, MAX_PHOTOS - items.length)
      .map<PhotoItem>((file) => ({
        key: crypto.randomUUID(),
        preview: URL.createObjectURL(file),
        file,
        status: "uploading",
        progress: 0,
      }));
    onChange((all) => [...all, ...added]);
    for (const item of added) start(item);
  }
  function remove(item: PhotoItem) {
    URL.revokeObjectURL(item.preview);
    onChange((all) => all.filter((other) => other.key !== item.key));
  }
  return { start, add, remove };
}

/** Photos for a place or review; each one uploads as soon as it is chosen. Forms leave it out when Cloudinary is not set up. */
export function PhotoField(props: {
  items: PhotoItem[];
  onChange: (update: (items: PhotoItem[]) => PhotoItem[]) => void;
  onInvalid: () => void;
}) {
  const uploads = useUploads(props);
  return (
    <ul className="flex flex-wrap gap-2">
      {props.items.map((item, index) => (
        <PhotoTile
          key={item.key}
          item={item}
          n={index + 1}
          onRetry={() => uploads.start(item)}
          onRemove={() => uploads.remove(item)}
        />
      ))}
      {props.items.length < MAX_PHOTOS && <AddPhoto onFiles={uploads.add} />}
    </ul>
  );
}

function PhotoTile({
  item,
  n,
  onRetry,
  onRemove,
}: {
  item: PhotoItem;
  /** The photo's place in the list, counted from 1, for the buttons' names. */
  n: number;
  onRetry: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations("submit");
  return (
    <li className="relative size-22 overflow-hidden rounded-md">
      {/* biome-ignore lint/performance/noImgElement: a local preview of a file the person just chose. */}
      <img src={item.preview} alt="" className="size-full object-cover" />
      <UploadState item={item} n={n} onRetry={onRetry} />
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("removePhoto", { n })}
        className="absolute top-0 right-0 flex size-11 items-start justify-end p-1"
      >
        <span className="flex size-6 items-center justify-center rounded-full bg-surface text-text shadow-1">
          <X aria-hidden="true" className="size-4" />
        </span>
      </button>
    </li>
  );
}

/** A progress line while the photo uploads, or the failure with a way to try again. */
function UploadState({
  item,
  n,
  onRetry,
}: {
  item: PhotoItem;
  n: number;
  onRetry: () => void;
}) {
  const t = useTranslations("submit");
  if (item.status === "uploading")
    return (
      <div
        role="progressbar"
        aria-label={t("photoUploading", { n })}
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
    );
  if (item.status === "failed")
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-danger-tint text-sm font-semibold text-danger">
        {t("photoFailed")}
        <button
          type="button"
          onClick={onRetry}
          aria-label={t("retryPhoto", { n })}
          className="flex size-9 items-center justify-center rounded-full"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
        </button>
      </div>
    );
  return null;
}

/** The add tile; its file input stays hidden and is emptied after each pick, so the same file can be picked again. */
function AddPhoto({ onFiles }: { onFiles: (files: File[]) => void }) {
  const t = useTranslations("submit");
  const input = useRef<HTMLInputElement>(null);
  return (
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
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
    </li>
  );
}
