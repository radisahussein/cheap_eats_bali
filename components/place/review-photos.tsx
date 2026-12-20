"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { PhotoViewer } from "./photo-viewer";

/**
 * The tile shows at 72 px, so it asks Cloudinary for a 216 px square (three device pixels per
 * CSS pixel), chained after the stored address's resize, instead of the full photo.
 */
const tile = (url: string) =>
  url.replace(/\/upload\/([^/]+)\//, "/upload/$1/c_fill,w_216,h_216/");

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
                src={tile(url)}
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
