import { Map as MapIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { StatusPage } from "@/components/status-page";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";

export default async function PlaceNotFound() {
  const [t, tStatus] = await Promise.all([
    getTranslations("placePage"),
    getTranslations("status"),
  ]);
  return (
    <StatusPage title={t("notFoundTitle")} body={t("notFoundBody")}>
      <Link href="/map" className={buttonStyles.primary}>
        <MapIcon aria-hidden="true" />
        {tStatus("backToMap")}
      </Link>
    </StatusPage>
  );
}
