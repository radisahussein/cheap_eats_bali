import { vi } from "vitest";

// getLocale reads the language the proxy put on the request, and tests call actions with no request.
vi.mock("next-intl/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next-intl/server")>()),
  getLocale: async () => "en",
}));

// after() only works inside a request; tests run the scheduled call at once so they can see what it sent.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => {
    void task();
  },
}));
