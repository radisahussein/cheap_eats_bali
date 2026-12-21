import type { MetadataRoute } from "next";
import { env, loadsSampleData } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    // Sign-in, add-a-place and admin pages have nothing for a search to find.
    rules: loadsSampleData
      ? { userAgent: "*", disallow: "/" }
      : {
          userAgent: "*",
          allow: "/",
          disallow: [
            "/api/",
            "/*/admin",
            "/*/submit",
            "/*/sign-in",
            "/*/sign-up",
            "/*/profile/me",
          ],
        },
    sitemap: `${env.NEXT_PUBLIC_SITE_URL}/sitemap.xml`,
  };
}
