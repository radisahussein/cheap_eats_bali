import { getTranslations } from "next-intl/server";
import { PriceTag } from "@/components/place/price-tag";
import { Rating } from "@/components/place/rating";
import { Link } from "@/i18n/navigation";
import type { ProfilePlace } from "@/lib/queries/profile";

/** A place in someone's list: the map list's row, as a link to the place page. */
export async function ProfilePlaceRow({ place }: { place: ProfilePlace }) {
  const t = await getTranslations("place");
  return (
    <li className="border-b border-line">
      <Link
        href={`/places/${place.id}`}
        className="flex items-start gap-3 px-1 py-3.5 transition-colors duration-(--dur-fast) hover:bg-bg"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-md font-semibold">{place.name}</span>
          <span className="block text-sm text-muted">
            {t(`category.${place.category}`)} · {place.area}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
          <PriceTag
            range={place.priceRange}
            label={t(`priceShort.${place.priceRange}`)}
          />
          <Rating rating={place.rating} reviewCount={place.reviewCount} />
        </span>
      </Link>
    </li>
  );
}
