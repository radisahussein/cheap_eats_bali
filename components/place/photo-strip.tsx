"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

/** Place photos in a swipeable strip (a grid on desktop); a tap opens one full size. */
export function PhotoStrip({
  photos,
  name,
}: {
  photos: { id: string; url: string }[];
  name: string;
}) {
  const t = useTranslations("placePage");
  const [open, setOpen] = useState<number | null>(null);
  const total = photos.length;

  return (
    <Dialog.Root
      open={open !== null}
      onOpenChange={(next) => !next && setOpen(null)}
    >
      <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {photos.map((photo, index) => (
          <li
            key={photo.id}
            className="relative w-[85%] shrink-0 snap-center first:lg:col-span-4 lg:w-auto"
          >
            <button
              type="button"
              onClick={() => setOpen(index)}
              aria-label={t("photoOpen", { n: index + 1, total })}
              className="block w-full overflow-hidden rounded-lg"
            >
              {/* biome-ignore lint/performance/noImgElement: the address already carries Cloudinary's resize and format transformation. */}
              <img
                src={photo.url}
                alt={t("photoAlt", { n: index + 1, name })}
                loading={index === 0 ? "eager" : "lazy"}
                className={`aspect-[4/3] w-full object-cover ${index === 0 ? "lg:aspect-[16/10]" : ""}`}
              />
            </button>
            <span className="absolute right-2 bottom-2 rounded-sm bg-surface px-2 py-0.5 text-xs tabular shadow-1 lg:hidden">
              {t("photoCounter", { current: index + 1, total })}
            </span>
          </li>
        ))}
      </ul>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1300] bg-black/80 data-[state=open]:animate-[fade-in_var(--dur-base)_var(--ease-out)] data-[state=closed]:animate-[fade-out_var(--dur-fast)_var(--ease-out)_forwards]" />
        <Dialog.Content className="fixed inset-4 z-[1300] flex items-center justify-center focus:outline-none data-[state=open]:animate-[pop-in_var(--dur-base)_var(--ease-out)] data-[state=closed]:animate-[pop-out_var(--dur-fast)_var(--ease-out)_forwards]">
          <Dialog.Title className="sr-only">
            {t("photoViewer", { name })}
          </Dialog.Title>
          <Dialog.Description className="sr-only">
            {open !== null && t("photoCounter", { current: open + 1, total })}
          </Dialog.Description>
          {open !== null && (
            // biome-ignore lint/performance/noImgElement: the address already carries Cloudinary's resize and format transformation.
            <img
              src={photos[open].url}
              alt={t("photoAlt", { n: open + 1, name })}
              className="max-h-full max-w-full rounded-lg object-contain"
            />
          )}
          <Dialog.Close
            aria-label={t("photoClose")}
            className="pressable absolute top-0 right-0 flex size-11 items-center justify-center rounded-full bg-surface text-text shadow-2"
          >
            <X aria-hidden="true" className="size-5" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
