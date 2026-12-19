import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/lib/auth";
import { getAdminStats } from "@/lib/queries/admin";

export default async function AdminPage() {
  await requireAdmin();
  const [stats, t] = await Promise.all([
    getAdminStats(),
    getTranslations("admin"),
  ]);
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[1120px] px-4 pt-8 pb-16 lg:px-8"
    >
      <h1 className="text-xl font-semibold tracking-[-0.005em]">
        {t("title")}
      </h1>
      <p className="mt-2 text-base text-muted tabular">
        {t("places", { count: stats.places })} ·{" "}
        {t("reviews", { count: stats.reviews })} ·{" "}
        {t("users", { count: stats.users })} ·{" "}
        <span className={stats.reports > 0 ? "font-semibold text-danger" : ""}>
          {t("reports", { count: stats.reports })}
        </span>
      </p>
    </main>
  );
}
