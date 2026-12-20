"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

/** One photo full size over the page; Escape, a tap outside or the close button ends it. */
export function PhotoViewer({
  urls,
  open,
  title,
  alt,
  onClose,
}: {
  urls: string[];
  /** The index of the photo shown, or null when closed. */
  open: number | null;
  title: string;
  alt: (n: number) => string;
  onClose: () => void;
}) {
  const t = useTranslations("placePage");
  return (
    <Dialog.Root
      open={open !== null}
      onOpenChange={(next) => !next && onClose()}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1300] bg-black/80 data-[state=open]:animate-[fade-in_var(--dur-base)_var(--ease-out)] data-[state=closed]:animate-[fade-out_var(--dur-fast)_var(--ease-out)_forwards]" />
        <Dialog.Content className="fixed inset-4 z-[1300] flex items-center justify-center focus:outline-none data-[state=open]:animate-[pop-in_var(--dur-base)_var(--ease-out)] data-[state=closed]:animate-[pop-out_var(--dur-fast)_var(--ease-out)_forwards]">
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <Dialog.Description className="sr-only">
            {open !== null &&
              t("photoCounter", { current: open + 1, total: urls.length })}
          </Dialog.Description>
          {open !== null && (
            // biome-ignore lint/performance/noImgElement: the address already carries Cloudinary's resize and format transformation.
            <img
              src={urls[open]}
              alt={alt(open + 1)}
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
