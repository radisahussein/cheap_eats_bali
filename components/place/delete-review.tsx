"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { LoaderCircle, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles, dialogStyles } from "@/components/ui/styles";
import { usePathname, useRouter } from "@/i18n/navigation";
import { deleteReview } from "@/lib/actions/reviews";
import { useSaveToast } from "./use-save-toast";

/** Lets the writer take back their own review, after a confirm, since it cannot be undone. */
export function DeleteReviewButton({ reviewId }: { reviewId: string }) {
  const t = useTranslations("community");
  const router = useRouter();
  const pathname = usePathname();
  const { fail, toast } = useSaveToast();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await deleteReview(reviewId);
      if (!result.success) throw new Error(result.error);
      // The review, and this button with it, leaves the page; the page itself says it went.
      router.replace(`${pathname}?deleted=${reviewId}`, { scroll: false });
    } catch {
      setBusy(false);
      fail();
    }
  }

  return (
    <>
      <Dialog.Root>
        <Dialog.Trigger className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-danger">
          <Trash2 aria-hidden="true" className="size-4" />
          {t("deleteReview")}
        </Dialog.Trigger>
        <ConfirmDelete busy={busy} onConfirm={remove} />
      </Dialog.Root>
      {toast}
    </>
  );
}

function ConfirmDelete({
  busy,
  onConfirm,
}: {
  busy: boolean;
  onConfirm: () => void;
}) {
  const t = useTranslations("community");
  return (
    <Dialog.Portal>
      <Dialog.Overlay className={dialogStyles.overlay} />
      <Dialog.Content className={dialogStyles.panel}>
        <Dialog.Title className="text-lg font-semibold">
          {t("deleteReviewTitle")}
        </Dialog.Title>
        <Dialog.Description className="mt-2 text-base">
          {t("deleteReviewText")}
        </Dialog.Description>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Dialog.Close className={buttonStyles.secondary}>
            {t("keepReview")}
          </Dialog.Close>
          <button
            type="button"
            onClick={onConfirm}
            aria-busy={busy}
            className={buttonStyles.danger}
          >
            {busy ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Trash2 aria-hidden="true" />
            )}
            {busy ? t("deleting") : t("deleteReviewConfirm")}
          </button>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
