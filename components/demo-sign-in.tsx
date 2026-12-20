import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/shell/avatar";
import { demoSignIn } from "@/lib/actions/auth";
import { type AppUser, listDemoUsers } from "@/lib/queries/users";

/** Lists the seeded demo accounts; picking one signs in with a cookie. */
export async function DemoSignIn({ redirectTo }: { redirectTo: string }) {
  const [accounts, t] = await Promise.all([
    listDemoUsers(),
    getTranslations("signIn"),
  ]);
  return (
    <>
      <h2 className="text-lg font-semibold tracking-[-0.005em]">
        {t("demoTitle")}
      </h2>
      <p className="mt-2 text-sm text-muted">{t("demoBody")}</p>
      <form action={demoSignIn} className="mt-4">
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <ul className="divide-y divide-line border-y border-line">
          {accounts.map((account) => (
            <li key={account.id}>
              <AccountButton account={account} />
            </li>
          ))}
        </ul>
      </form>
    </>
  );
}

/** One account's row; it submits the form, so it signs in straight away rather than opening anything. */
async function AccountButton({ account }: { account: AppUser }) {
  const t = await getTranslations("signIn");
  const role = account.role === "admin" ? t("demoAdmin") : t("demoUser");
  return (
    <button
      type="submit"
      name="userId"
      value={account.id}
      aria-label={`${t("signInAs", { username: account.username })}, ${role}`}
      className="flex min-h-14 w-full items-center gap-3 px-1 text-left hover:bg-bg"
    >
      <Avatar username={account.username} avatarUrl={account.avatarUrl} />
      <span className="flex-1 text-base font-semibold">
        @{account.username}
      </span>
      <span
        className={`rounded-sm px-2 py-0.5 text-xs font-medium ${
          account.role === "admin"
            ? "bg-brand-tint text-brand-tint-text"
            : "text-muted"
        }`}
      >
        {role}
      </span>
    </button>
  );
}
