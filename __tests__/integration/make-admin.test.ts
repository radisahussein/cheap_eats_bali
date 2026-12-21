import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { makeAdmin } from "@/lib/make-admin";

describe("makeAdmin", () => {
  it("promotes the person with that username and nobody else", async () => {
    expect(await makeAdmin(db, "ayu_demo")).toBe(true);
    const roleOf = async (username: string) =>
      (
        await db
          .select({ role: users.role })
          .from(users)
          .where(eq(users.username, username))
      )[0].role;
    expect(await roleOf("ayu_demo")).toBe("admin");
    expect(await roleOf("komang_demo")).toBe("user");
  });

  it("reports false when nobody has that username", async () => {
    expect(await makeAdmin(db, "nobody_here")).toBe(false);
  });
});
