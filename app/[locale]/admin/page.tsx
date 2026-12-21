import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { PlaceManager } from "@/components/admin/place-manager";
import { ReportQueue } from "@/components/admin/report-queue";
import { UserManager } from "@/components/admin/user-manager";
import { FlashToast } from "@/components/place/flash-toast";
import { Tabs } from "@/components/ui/tabs";
import { requireAdmin } from "@/lib/auth";
import {
  type AdminPlace,
  type AdminUser,
  getAdminPlaces,
  getAdminStats,
  getAdminUsers,
  getReportQueue,
  type ReportItem,
} from "@/lib/queries/admin";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; saved?: string }>;
}) {
  const admin = await requireAdmin();
  const { q: query, saved } = await searchParams;
  // A repeated q arrives as a list; that is no search rather than a broken page.
  const q = z.string().catch("").parse(query).slice(0, 100);
  const [stats, reports, places, users, t] = await Promise.all([
    getAdminStats(),
    getReportQueue(),
    getAdminPlaces(q),
    getAdminUsers(),
    getTranslations("admin"),
  ]);
  return (
    <main
      id="main"
      className="relative mx-auto w-full max-w-[1120px] px-4 pt-8 pb-16 lg:px-8"
    >
      {saved !== undefined && <FlashToast text={t("saved")} param="saved" />}
      <h1 className="text-xl font-semibold tracking-[-0.005em]">
        {t("title")}
      </h1>
      <StatsLine stats={stats} />
      <div className="mt-6">
        <AdminTabs
          q={q}
          reports={reports}
          places={places}
          users={users}
          adminId={admin.id}
        />
      </div>
    </main>
  );
}

/** Reports open first, or Places while a place search is in the address. */
async function AdminTabs({
  q,
  reports,
  places,
  users,
  adminId,
}: {
  q: string;
  reports: ReportItem[];
  places: AdminPlace[];
  users: AdminUser[];
  adminId: string;
}) {
  const t = await getTranslations("admin");
  return (
    <Tabs
      initial={q ? "places" : "reports"}
      tabs={[
        {
          id: "reports",
          label: t("tabReports"),
          count: reports.length,
          content: <ReportQueue items={reports} />,
        },
        {
          id: "places",
          label: t("tabPlaces"),
          count: places.length,
          content: <PlaceManager places={places} query={q} />,
        },
        {
          id: "users",
          label: t("tabUsers"),
          count: users.length,
          content: <UserManager users={users} currentUserId={adminId} />,
        },
      ]}
    />
  );
}

/** Live places, with removed ones named apart so the line adds up to the Places tab, then reviews, users and open reports. */
async function StatsLine({
  stats,
}: {
  stats: Awaited<ReturnType<typeof getAdminStats>>;
}) {
  const t = await getTranslations("admin");
  return (
    // Each count stays on one line, and a line breaks only after a dot.
    <p className="mt-2 text-base text-muted tabular [&>span]:whitespace-nowrap">
      <span>
        {t("places", { count: stats.places })}
        {stats.removedPlaces > 0 &&
          ` ${t("removedPlaces", { count: stats.removedPlaces })}`}
        {" ·"}
      </span>{" "}
      <span>{t("reviews", { count: stats.reviews })} ·</span>{" "}
      <span>{t("users", { count: stats.users })} ·</span>{" "}
      <span className={stats.reports > 0 ? "font-semibold text-danger" : ""}>
        {t("reports", { count: stats.reports })}
      </span>
    </p>
  );
}
