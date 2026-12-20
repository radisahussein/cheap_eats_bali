"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { PhotoViewer } from "./photo-viewer";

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
  const alt = (n: number) => t("photoAlt", { n, name });

  return (
    <>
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
                alt={alt(index + 1)}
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
      <PhotoViewer
        urls={photos.map((photo) => photo.url)}
        open={open}
        title={t("photoViewer", { name })}
        alt={alt}
        onClose={() => setOpen(null)}
      />
    </>
  );
}
