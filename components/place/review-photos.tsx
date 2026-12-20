"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { PhotoViewer } from "./photo-viewer";

/** A review's photos as small tiles; a tap opens one full size. */
export function ReviewPhotos({ urls }: { urls: string[] }) {
  const t = useTranslations("placePage");
  const [open, setOpen] = useState<number | null>(null);
  const total = urls.length;
  const alt = (n: number) => t("reviewPhotoAlt", { n, total });

  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-2">
        {urls.map((url, index) => (
          <li key={url}>
            <button
              type="button"
              onClick={() => setOpen(index)}
              className="pressable block overflow-hidden rounded-sm"
            >
              {/* biome-ignore lint/performance/noImgElement: the address already carries Cloudinary's resize and format transformation. */}
              <img
                src={url}
                alt={alt(index + 1)}
                loading="lazy"
                className="size-[72px] object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      <PhotoViewer
        urls={urls}
        open={open}
        title={t("reviewPhotos")}
        alt={alt}
        onClose={() => setOpen(null)}
      />
    </>
  );
}
