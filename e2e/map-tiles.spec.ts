import { expect, test } from "@playwright/test";
import { INTRO_COOKIE } from "../lib/constants";

// One opaque pixel of rgb(230, 40, 40); the browser stretches it over each 256px tile.
const RED_TILE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN4pqEBAAMuATcNPhkWAAAAAElFTkSuQmCC",
  "base64",
);

// The bug: at the map's quarter-step zooms, thin light lines ran between the tiles.
test("the map's tiles meet without lines between them at its opening zoom", async ({
  page,
  context,
  baseURL,
}) => {
  await context.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({ contentType: "image/png", body: RED_TILE }),
  );
  await context.addCookies([{ name: INTRO_COOKIE, value: "1", url: baseURL }]);
  await page.goto("/map");

  // Leaflet fades each tile in, and keeps the last zoom's tiles until the new ones show.
  const tiles = page.locator(".leaflet-tile-container");
  await expect
    .poll(() =>
      tiles.evaluateAll((levels) =>
        levels.length === 1 &&
        [...levels[0].querySelectorAll("img")].every(
          (img) =>
            img.classList.contains("leaflet-tile-loaded") &&
            img.style.opacity === "1",
        )
          ? levels[0].getAttribute("style")
          : null,
      ),
    )
    // A whole-step zoom draws tiles at their own size, where no line shows anyway.
    .toMatch(/scale\((?!1\))[\d.]+\)/);

  await page.addStyleTag({
    content:
      "body * { visibility: hidden !important; transition: none !important } .leaflet-tile-pane, .leaflet-tile-pane * { visibility: visible !important }",
  });
  const box = await page.locator(".leaflet-container").boundingBox();
  if (!box) throw new Error("The map has no box");
  const shot = await page.screenshot({ clip: box });

  const offColour = await page.evaluate(async (png) => {
    const img = new Image();
    img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const canvas = new OffscreenCanvas(img.width, img.height);
    const draw = canvas.getContext("2d");
    if (!draw) throw new Error("No canvas");
    draw.drawImage(img, 0, 0);
    const { data } = draw.getImageData(0, 0, img.width, img.height);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const off =
        Math.abs(data[i] - 230) +
        Math.abs(data[i + 1] - 40) +
        Math.abs(data[i + 2] - 40);
      if (off > 24) count += 1;
    }
    return count;
  }, shot.toString("base64"));
  expect(offColour).toBe(0);
});
