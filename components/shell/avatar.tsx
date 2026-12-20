import Image from "next/image";

/** A circle, 32px unless `large`: the account picture, or the first letter of the username. */
export function Avatar({
  username,
  avatarUrl,
  large = false,
}: {
  username: string;
  avatarUrl: string | null;
  large?: boolean;
}) {
  const size = large ? 64 : 32;
  const sizeClass = large ? "size-16 text-2xl" : "size-8 text-sm";
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt=""
        width={size}
        height={size}
        unoptimized
        className={`${sizeClass} rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex ${sizeClass} items-center justify-center rounded-full bg-brand-tint font-semibold text-brand-tint-text ring-1 ring-brand/20 ring-inset`}
    >
      {username.charAt(0).toUpperCase()}
    </span>
  );
}
