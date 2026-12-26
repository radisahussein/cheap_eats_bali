"use client";

import { Map as MapIcon, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusPage } from "@/components/status-page";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";

export default function ErrorPage({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  const t = useTranslations("status");
  return (
    <StatusPage title={t("errorTitle")} body={t("errorBody")}>
      <button
        type="button"
        onClick={() => unstable_retry()}
        className={buttonStyles.primary}
      >
        <RefreshCw aria-hidden="true" />
        {t("reload")}
      </button>
      <Link href="/map" className={buttonStyles.secondary}>
        <MapIcon aria-hidden="true" />
        {t("backToMap")}
      </Link>
    </StatusPage>
  );
}
