"use client";

import { useEffect, useState } from "react";
import { Toast, type ToastMessage } from "@/components/ui/toast";

/** Shows one message when the page opens, then drops the ?added mark so a reload or a shared link does not repeat it. */
export function FlashToast({ text }: { text: string }) {
  const [toast, setToast] = useState<ToastMessage | null>({
    tone: "status",
    text,
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("added");
    window.history.replaceState(null, "", url);
  }, []);
  return <Toast toast={toast} onDismiss={() => setToast(null)} />;
}
