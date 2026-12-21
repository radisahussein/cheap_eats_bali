// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Analytics } from "@/components/analytics";
import { track } from "@/lib/analytics-events";

const init = vi.fn();
const capture = vi.fn();
vi.mock("posthog-js", () => ({
  default: { init, register: vi.fn(), capture },
}));

afterEach(cleanup);

describe("Analytics without a key", () => {
  it("loads nothing and records nothing", async () => {
    render(
      <Analytics
        apiKey={undefined}
        apiHost="https://us.i.posthog.com"
        context={{}}
      />,
    );
    track("place_opened", { place_id: "p1" });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(init).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
  });
});
