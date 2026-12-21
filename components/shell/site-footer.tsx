import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { OWNER } from "@/lib/constants";

const linkClass = "underline hover:text-text";

/** The copyright line and the owner's public contact details, at the foot of every page. */
export async function SiteFooter({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "footer" });
  return (
    <footer className="mt-auto border-line border-t bg-surface px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] text-muted text-xs">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
        <p>{t("copyright", { name: OWNER.name })}</p>
        <nav
          aria-label={t("contact")}
          className="flex flex-wrap justify-center gap-x-3"
        >
          <a className={linkClass} href={`mailto:${OWNER.email}`}>
            {OWNER.email}
          </a>
          <a className={linkClass} href={OWNER.github} rel="noopener">
            GitHub
          </a>
          <a className={linkClass} href={OWNER.linkedin} rel="noopener">
            LinkedIn
          </a>
          <Link className={linkClass} href="/privacy">
            {t("privacy")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
