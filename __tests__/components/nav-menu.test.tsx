// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type MenuUser, NavMenu } from "@/components/shell/nav-menu";
import { renderWithIntl } from "./render";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/lib/actions/auth", () => ({ demoSignOut: vi.fn() }));
vi.mock("@/lib/actions/locale", () => ({ setLocale: vi.fn() }));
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
    expect(document.activeElement?.textContent).toBe("Map");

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
      "Map",
      "Add a place",
      "My profile",
      "About Cheap Eats Bali",
    ]);
    cleanup();
    renderWithIntl(<NavMenu user={admin} signOutVia="demo" />);
    expect(panelLinks()).toEqual([
      "Map",
      "Add a place",
      "My profile",
      "Admin",
      "About Cheap Eats Bali",
    ]);
  });

  it("offers sign-in instead of profile and sign-out when signed out", () => {
    renderWithIntl(<NavMenu user={null} signOutVia="demo" />, "id");
    expect(screen.getByRole("button", { name: "Menu" })).toBeDefined();
    expect(panelLinks()).toEqual([
      "Peta",
      "Tambah tempat",
      "Masuk",
      "Tentang Cheap Eats Bali",
    ]);
    expect(panel().textContent).not.toContain("Keluar");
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
