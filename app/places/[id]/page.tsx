import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { PriceTag } from "@/components/place/price-tag";
import { findActivePlace } from "@/lib/queries/places";

/** A first version of the place page: enough to land on from the map. */
export default async function PlacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = z.uuid().safeParse((await params).id);
  const place = id.success ? await findActivePlace(id.data) : null;
  if (!place) notFound();
  const [t, tPlace, tStatus] = await Promise.all([
    getTranslations("placePage"),
    getTranslations("place"),
    getTranslations("status"),
  ]);

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[640px] px-4 pt-4 pb-16 lg:px-8 lg:pt-8"
    >
      <Link
        href="/"
        className="-ml-2 inline-flex h-11 items-center gap-2 px-2 text-base font-medium text-brand-text hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        {tStatus("backToMap")}
      </Link>
      <h1 className="mt-4 font-display text-display-sm font-bold lg:text-display">
        {place.name}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {tPlace(`category.${place.category}`)} · {place.area}
      </p>
      <div className="mt-4">
        <PriceTag
          range={place.priceRange}
          label={tPlace(`priceFull.${place.priceRange}`)}
        />
      </div>
      <p className="mt-8 max-w-[65ch] text-base text-muted">
        {t("comingSoon")}
      </p>
    </main>
  );
}
