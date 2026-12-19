import { Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { StatusPage } from "@/components/status-page";
import { buttonStyles } from "@/components/ui/styles";

export default async function NotFound() {
  const t = await getTranslations("status");
  return (
    <StatusPage title={t("notFoundTitle")} body={t("notFoundBody")}>
      <Link href="/" className={buttonStyles.primary}>
        <MapIcon aria-hidden="true" />
        {t("backToMap")}
      </Link>
    </StatusPage>
  );
}
