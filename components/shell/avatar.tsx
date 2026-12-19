import Image from "next/image";

/** A 32px circle: the account picture, or the first letter of the username. */
export function Avatar({
  username,
  avatarUrl,
}: {
  username: string;
  avatarUrl: string | null;
}) {
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt=""
        width={32}
        height={32}
        unoptimized
        className="size-8 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-8 items-center justify-center rounded-full bg-brand-tint text-sm font-semibold text-brand-tint-text"
    >
      {username.charAt(0).toUpperCase()}
    </span>
  );
}
