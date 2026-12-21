import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/** Locale-aware Link, usePathname and useRouter: hrefs are written without the /en or /id prefix. */
export const { Link, usePathname, useRouter } = createNavigation(routing);
