import { buildSeed } from "@/lib/db/seed";

export const [ayu, komang, wayan, putu] = buildSeed().users.filter(
  (u) => u.role === "user",
);

/** The pieces of the loaded app a fixture needs. */
interface Loaded {
  db: typeof import("@/lib/db").db;
  schema: typeof import("@/lib/db/schema");
}

/** A place with no activity of its own, so counts in one test never depend on another. */
export async function freshPlace({ db, schema }: Loaded, name: string) {
  const [place] = await db
    .insert(schema.places)
    .values({
      name,
      slug: `test-${crypto.randomUUID()}`,
      description: "Nasi campur dengan sambal matah, ramai saat makan siang.",
      lat: "-8.6481",
      lng: "115.1385",
      area: "Canggu",
      category: "warung",
      priceRange: "<20k",
      submittedBy: ayu.id,
    })
    .returning();
  return place;
}
