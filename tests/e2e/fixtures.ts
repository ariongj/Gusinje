import { test as base, expect, type Page } from "@playwright/test";

/**
 * Pages under test never reach third-party servers: map tiles and other
 * remote requests are refused (the pages must cope), and page errors fail
 * the test.
 */
export const test = base.extend<{ errors: string[] }>({
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
    await use(errors);
    expect(errors, "uncaught page errors").toEqual([]);
  },
});

export { expect };

/** Requests that leave the browser for a server (anything but GET of local files). */
export function trackWrites(page: Page): string[] {
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET" && r.method() !== "HEAD") writes.push(`${r.method()} ${r.url()}`);
  });
  return writes;
}

type MapHandle = {
  getLayer(id: string): unknown;
  getContainer(): HTMLElement;
  project(lngLat: [number, number]): { x: number; y: number };
  queryRenderedFeatures(options: { layers: string[] }): { properties: { key?: string }; geometry: { type: string; coordinates: unknown } }[];
};

/**
 * Where a place's pin is on the 3D map, in window coordinates, once the camera
 * has settled. The map draws its pins itself (WebGL), so tests find them
 * through the map, which automated browsers can reach as `window.__valleyMap`.
 */
export async function pinPoint(page: Page, key: string): Promise<{ x: number; y: number }> {
  const locate = () =>
    page.evaluate((k) => {
      const m = (window as unknown as { __valleyMap?: MapHandle }).__valleyMap;
      if (!m?.getLayer("guide-place-pins")) return null;
      const hit = m
        .queryRenderedFeatures({ layers: ["guide-selected-pin", "guide-place-pins", "guide-place-pins-near", "guide-business-pins", "guide-business-pins-near"] })
        .find((f) => f.properties.key === k && f.geometry.type === "Point");
      if (!hit) return null;
      const p = m.project(hit.geometry.coordinates as [number, number]);
      const rect = m.getContainer().getBoundingClientRect();
      return { x: rect.left + p.x, y: rect.top + p.y };
    }, key);
  let last: { x: number; y: number } | null = null;
  await expect
    .poll(
      async () => {
        const now = await locate();
        const still = !!now && !!last && Math.hypot(now.x - last.x, now.y - last.y) < 1;
        last = now;
        return still;
      },
      { timeout: 45_000, intervals: [500] },
    )
    .toBe(true);
  return last!;
}

/** The opening view shows both villages in the open part of the map: under the map's top edge, above the strip and the row of seasons. */
export async function expectVillagesInView(page: Page, path: string) {
  await page.goto(path);
  const strip = page.getByRole("navigation", { name: "Places in this view" });
  await expect(strip).toBeVisible({ timeout: 20_000 });
  const map = (await page.getByRole("region", { name: "Map of places and listings" }).boundingBox())!;
  const seasons = page.getByRole("group", { name: "What the ground looks like" });
  for (const key of ["place:gusinje", "place:vusanje"]) {
    const pin = await pinPoint(page, key);
    // Room for the name over the pin, and for the pin itself under it.
    expect(pin.y - 40, `${path} ${key}`).toBeGreaterThan(map.y);
    expect(pin.y + 14, `${path} ${key}`).toBeLessThan(((await seasons.isVisible()) ? await seasons.boundingBox() : await strip.boundingBox())!.y);
    expect(pin.x, `${path} ${key}`).toBeGreaterThan(map.x + 20);
    expect(pin.x, `${path} ${key}`).toBeLessThan(map.x + map.width - 20);
  }
}
