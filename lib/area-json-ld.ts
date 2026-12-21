import type { AreaPlace } from "./queries/area-places";

/** The area page as schema.org data: a collection whose items are its places. */
export function areaJsonLd({
  area,
  title,
  locale,
  site,
  slug,
  places,
  priceLabel,
}: {
  area: string;
  title: string;
  locale: string;
  site: string;
  slug: string;
  places: AreaPlace[];
  priceLabel: (place: AreaPlace) => string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    url: `${site}/${locale}/areas/${slug}`,
    inLanguage: locale,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: places.map((place, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: restaurant(place, { area, site, locale, priceLabel }),
      })),
    },
  };
}

function restaurant(
  place: AreaPlace,
  {
    area,
    site,
    locale,
    priceLabel,
  }: {
    area: string;
    site: string;
    locale: string;
    priceLabel: (place: AreaPlace) => string;
  },
) {
  return {
    "@type": "Restaurant",
    name: place.name,
    url: `${site}/${locale}/places/${place.slug}`,
    priceRange: priceLabel(place),
    ...(place.cuisines.length > 0 && { servesCuisine: place.cuisines }),
    address: {
      "@type": "PostalAddress",
      addressLocality: area,
      addressRegion: "Bali",
      addressCountry: "ID",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: place.lat,
      longitude: place.lng,
    },
    // Only reviews from this community, never copied from elsewhere.
    ...(place.rating !== null && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: place.rating,
        reviewCount: place.reviewCount,
      },
    }),
  };
}
