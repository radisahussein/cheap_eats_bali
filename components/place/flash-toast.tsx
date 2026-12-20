"use client";

import { useEffect, useState } from "react";
import { Toast, type ToastMessage } from "@/components/ui/toast";

/** Shows one message when the page opens, then drops its one-time mark (such as ?added) so a reload or a shared link does not repeat it. */
export function FlashToast({ text, param }: { text: string; param: string }) {
  const [toast, setToast] = useState<ToastMessage | null>({
    tone: "status",
    text,
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete(param);
    window.history.replaceState(null, "", url);
  }, [param]);
  return <Toast toast={toast} onDismiss={() => setToast(null)} />;
}
