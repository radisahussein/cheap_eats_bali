"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/shell/avatar";
import { buttonStyles } from "@/components/ui/styles";
import { Toast, type ToastMessage } from "@/components/ui/toast";
import { changeUserAccess } from "@/lib/actions/admin";
import type { AdminUser } from "@/lib/queries/admin";
import type { UserAccessInput } from "@/lib/validations/admin";

const DONE = {
  promote: "madeAdmin",
  demote: "demotedDone",
  suspend: "suspendedDone",
  reinstate: "reinstatedDone",
} as const;

export function UserManager({
  users,
  currentUserId,
}: {
  users: AdminUser[];
  currentUserId: string;
}) {
  const t = useTranslations("admin");
  const format = useFormatter();
  const [pending, start] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function apply(user: AdminUser, change: UserAccessInput["change"]) {
    start(async () => {
      const result = await changeUserAccess({
        userId: user.id,
        change,
      }).catch(() => null);
      setToast(
        result?.success
          ? {
              tone: "status",
              text: t(DONE[change], { username: user.username }),
              action:
                change === "promote"
                  ? {
                      label: t("undo"),
                      onPress: () => apply(user, "demote"),
                    }
                  : undefined,
            }
          : { tone: "alert", text: t("failed") },
      );
    });
  }

  return (
    <>
      <ul>
        {users.map((user) => (
          <li
            key={user.id}
            className="flex flex-wrap items-center gap-3 border-b border-line py-3"
          >
            <Avatar username={user.username} avatarUrl={user.avatarUrl} />
            <div className="min-w-0 flex-1 basis-48">
              <p className="flex flex-wrap items-center gap-2 text-md font-semibold">
                @{user.username}
                <span className="rounded-sm bg-brand-tint px-2 py-0.5 text-sm font-medium text-brand-tint-text">
                  {user.role === "admin" ? t("roleAdmin") : t("roleUser")}
                </span>
                {user.suspended && (
                  <span className="rounded-sm bg-danger-tint px-2 py-0.5 text-sm font-medium text-danger">
                    {t("suspendedBadge")}
                  </span>
                )}
              </p>
              <p className="text-sm text-muted tabular">
                {t("userCounts", {
                  places: user.places,
                  reviews: user.reviews,
                })}{" "}
                ·{" "}
                {t("joined", {
                  date: format.dateTime(user.createdAt, {
                    dateStyle: "medium",
                  }),
                })}
              </p>
            </div>
            <div className="flex gap-2">
              {user.role === "user" && !user.suspended && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => apply(user, "promote")}
                  className={buttonStyles.secondary}
                >
                  {t("makeAdmin")}
                </button>
              )}
              {user.role === "admin" && user.id !== currentUserId && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => apply(user, "demote")}
                  className={buttonStyles.secondary}
                >
                  {t("makeMember")}
                </button>
              )}
              {user.role === "user" && user.id !== currentUserId && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    apply(user, user.suspended ? "reinstate" : "suspend")
                  }
                  className={
                    user.suspended
                      ? buttonStyles.secondary
                      : buttonStyles.danger
                  }
                >
                  {user.suspended ? t("reinstate") : t("suspend")}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
