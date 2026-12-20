"use client";

import { Ban, RotateCcw, ShieldCheck, ShieldOff } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/shell/avatar";
import { Toast, type ToastMessage } from "@/components/ui/toast";
import { changeUserAccess } from "@/lib/actions/admin";
import type { AdminUser } from "@/lib/queries/admin";
import type { UserAccessInput } from "@/lib/validations/admin";
import { type RowAction, RowMenu } from "./row-menu";

type Change = UserAccessInput["change"];

const DONE = {
  promote: "madeAdmin",
  demote: "demotedDone",
  suspend: "suspendedDone",
  reinstate: "reinstatedDone",
} as const;
/** The change that takes each one back, offered as Undo on its toast. */
const UNDO: Partial<Record<Change, Change>> = {
  promote: "demote",
  suspend: "reinstate",
};

/** Applies an access change and says how it went; making an admin and suspending offer Undo. */
function useAccess() {
  const t = useTranslations("admin");
  const [pending, start] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function apply(user: AdminUser, change: Change) {
    start(async () => {
      const result = await changeUserAccess({
        userId: user.id,
        change,
      }).catch(() => null);
      const undo = UNDO[change];
      setToast(
        result?.success
          ? {
              tone: "status",
              text: t(DONE[change], { username: user.username }),
              action: undo && {
                label: t("undo"),
                onPress: () => apply(user, undo),
              },
            }
          : { tone: "alert", text: t("failed") },
      );
    });
  }
  return {
    apply,
    pending,
    toastView: <Toast toast={toast} onDismiss={() => setToast(null)} />,
  };
}

export function UserManager({
  users,
  currentUserId,
}: {
  users: AdminUser[];
  currentUserId: string;
}) {
  const access = useAccess();
  return (
    <>
      <ul>
        {users.map((user) => (
          <li
            key={user.id}
            className="flex items-center gap-3 border-b border-line py-3"
          >
            <Avatar username={user.username} avatarUrl={user.avatarUrl} />
            <UserFacts user={user} />
            {user.id !== currentUserId && (
              <UserActions user={user} access={access} />
            )}
          </li>
        ))}
      </ul>
      {access.toastView}
    </>
  );
}

function UserFacts({ user }: { user: AdminUser }) {
  const t = useTranslations("admin");
  const format = useFormatter();
  return (
    <div className="min-w-0 flex-1">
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
        {t("userCounts", { places: user.places, reviews: user.reviews })} ·{" "}
        {t("joined", {
          date: format.dateTime(user.createdAt, { dateStyle: "medium" }),
        })}
      </p>
    </div>
  );
}

/** Another person's access changes: admins can be made members again; members can be made admins, or suspended. */
function UserActions({
  user,
  access: { apply, pending },
}: {
  user: AdminUser;
  access: ReturnType<typeof useAccess>;
}) {
  const t = useTranslations("admin");
  const action = (change: Change) => ({
    onPress: () => apply(user, change),
    disabled: pending,
  });
  const actions: RowAction[] =
    user.role === "admin"
      ? [{ label: t("makeMember"), icon: ShieldOff, ...action("demote") }]
      : [
          ...(user.suspended
            ? []
            : [
                {
                  label: t("makeAdmin"),
                  icon: ShieldCheck,
                  ...action("promote"),
                },
              ]),
          user.suspended
            ? { label: t("reinstate"), icon: RotateCcw, ...action("reinstate") }
            : {
                label: t("suspend"),
                icon: Ban,
                danger: true,
                ...action("suspend"),
              },
        ];
  return (
    <RowMenu
      label={t("actionsFor", { name: `@${user.username}` })}
      actions={actions}
    />
  );
}
