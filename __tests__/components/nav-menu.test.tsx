// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type MenuUser, NavMenu } from "@/components/shell/nav-menu";
import { AREAS } from "@/lib/constants";
import { renderWithIntl } from "./render";

vi.mock("@/i18n/navigation", async (original) => ({
  ...(await original<typeof import("@/i18n/navigation")>()),
  usePathname: () => "/",
}));
vi.mock("@/lib/actions/auth", () => ({ demoSignOut: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@clerk/nextjs", () => ({
  SignOutButton: ({ children }: { children: React.ReactNode }) => children,
}));

afterEach(cleanup);

const komang: MenuUser = {
  username: "komang_demo",
  avatarUrl: null,
  isAdmin: false,
};
const admin: MenuUser = {
  username: "admin_demo",
  avatarUrl: null,
  isAdmin: true,
};

// The panel is hidden with CSS and `inert`; jsdom applies no CSS, so tests read `inert`.
const panel = () => screen.getByRole("navigation", { hidden: true });
const panelLinks = () =>
  Array.from(panel().querySelectorAll("a"), (link) => link.textContent);

describe("NavMenu", () => {
  it("opens and closes from its button, reporting the state", async () => {
    const user = userEvent.setup();
    renderWithIntl(<NavMenu user={komang} signOutVia="demo" />);
    const button = screen.getByRole("button", {
      name: "Menu for @komang_demo",
    });

    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(panel().hasAttribute("inert")).toBe(true);

    await user.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(panel().hasAttribute("inert")).toBe(false);
    expect(button.getAttribute("aria-controls")).toBe(panel().id);

    await user.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(panel().hasAttribute("inert")).toBe(true);
  });

  it("closes on Escape and gives focus back to its button", async () => {
    const user = userEvent.setup();
    renderWithIntl(<NavMenu user={komang} signOutVia="demo" />);
    const button = screen.getByRole("button", {
      name: "Menu for @komang_demo",
    });

    await user.click(button);
    await user.tab();
    expect(document.activeElement?.textContent).toBe("Home");

    await user.keyboard("{Escape}");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("closes when a click lands outside it", async () => {
    const user = userEvent.setup();
    renderWithIntl(<NavMenu user={komang} signOutVia="demo" />);
    await user.click(
      screen.getByRole("button", { name: "Menu for @komang_demo" }),
    );
    await user.click(document.body);
    expect(panel().hasAttribute("inert")).toBe(true);
  });

  it("shows Admin only to admins", () => {
    renderWithIntl(<NavMenu user={komang} signOutVia="demo" />);
    expect(panelLinks()).toEqual([
      "Home",
      "Map",
      "Add a place",
      ...AREAS,
      "My profile",
      "en",
      "id",
      "About Cheap Eats Bali",
      "How it works",
      "Privacy",
    ]);
    cleanup();
    renderWithIntl(<NavMenu user={admin} signOutVia="demo" />);
    expect(panelLinks()).toEqual([
      "Home",
      "Map",
      "Add a place",
      ...AREAS,
      "My profile",
      "Admin",
      "en",
      "id",
      "About Cheap Eats Bali",
      "How it works",
      "Privacy",
    ]);
  });

  it("offers sign-in instead of profile and sign-out when signed out", () => {
    renderWithIntl(<NavMenu user={null} signOutVia="demo" />, "id");
    expect(screen.getByRole("button", { name: "Menu" })).toBeDefined();
    expect(panelLinks()).toEqual([
      "Beranda",
      "Peta",
      "Tambah tempat",
      ...AREAS,
      "Masuk",
      "en",
      "id",
      "Tentang Cheap Eats Bali",
      "Cara kerja",
      "Privasi",
    ]);
    expect(panel().textContent).not.toContain("Keluar");
  });

  // Growth plan: the home page's way to every area page, which search engines then find.
  it("links every area page from the menu", () => {
    renderWithIntl(<NavMenu user={null} signOutVia="demo" />);
    const link = screen.getByRole("link", { name: "Nusa Dua", hidden: true });
    expect(link.getAttribute("href")).toBe("/en/areas/nusa-dua");
  });

  it("signs a demo user out through a form", () => {
    renderWithIntl(<NavMenu user={komang} signOutVia="demo" />);
    const signOut = screen.getByRole("button", {
      name: "Sign out",
      hidden: true,
    });
    expect(signOut.closest("form")).not.toBeNull();
    expect(signOut.getAttribute("type")).toBe("submit");
  });
});
