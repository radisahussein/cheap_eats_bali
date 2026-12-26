import { Map as MapIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { StatusPage } from "@/components/status-page";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";

export default async function Forbidden() {
  const t = await getTranslations("status");
  return (
    <StatusPage title={t("forbiddenTitle")} body={t("forbiddenBody")}>
      <Link href="/map" className={buttonStyles.primary}>
        <MapIcon aria-hidden="true" />
        {t("backToMap")}
      </Link>
    </StatusPage>
  );
}
