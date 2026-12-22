import { expect, test } from "./fixtures";

test("home: the hero's photos name their places; pause, step and the peaks link to their pages", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/");
  const photos = page.getByRole("region", { name: "Photos of the valley" });
  await expect(photos.getByRole("link", { name: /^Gusinje/ })).toHaveAttribute("href", /\/en\/places\/gusinje\/$/);
  await expect(photos.getByText("Planeti", { exact: false })).toBeVisible();

  // Choosing a photo stops the slideshow and names the new place.
  await photos.getByRole("button", { name: /^Photo 2:/ }).click();
  await expect(photos.getByRole("link", { name: /^Vusanje/ })).toHaveAttribute("href", /\/en\/places\/vusanje\/$/);
  await expect(photos.getByRole("button", { name: "Play the photos" })).toBeVisible();
  await expect(photos.getByRole("group", { name: "2 of 7" })).not.toHaveAttribute("aria-hidden", "true");

  // The ridge drawn from elevation data names real places, each linked.
  const ridge = page.getByRole("figure").filter({ hasText: "drawn from elevation data" });
  for (const [name, slug] of [
    ["Zla Kolata", "zla-kolata"],
    ["Karanfili", "karanfili"],
  ]) {
    await expect(ridge.getByRole("link", { name })).toHaveAttribute("href", new RegExp(`/en/places/${slug}/$`));
  }

  // How long do you have: every plan flies in 3D and opens as days.
  const time = page.locator("section", { has: page.getByRole("heading", { name: "How long do you have?" }) });
  const fly = time.getByRole("link", { name: "Fly this journey in 3D" });
  await expect(fly).toHaveCount(4);
  await expect(fly.first()).toHaveAttribute("href", /\/en\/explore\/\?tour=a-few-hours$/);
  await expect(time.getByRole("link", { name: "See the days" }).first()).toHaveAttribute("href", /\/en\/plan\/itineraries\/a-few-hours\/$/);
});

test("home: the 3D band shows a photo first, and keeps it when the map can't load", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/");
  const band = page.getByRole("region", { name: "The whole valley, in three dimensions" });
  await band.scrollIntoViewIfNeeded();
  const photo = band.locator("img");
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

  // The map comes with its sources named; without any tiles it bows out instead of showing bare ground.
  const map = band.locator(".maplibregl-map");
  const source = band.getByRole("link", { name: "© OpenStreetMap" });
  await expect(map).toHaveCount(1, { timeout: 20_000 });
  await expect(source).toHaveCount(1);
  await expect(map).toHaveCount(0, { timeout: 20_000 });
  await expect(source).toHaveCount(0);
  await expect(photo).toBeVisible();
  await expect(band.getByRole("link", { name: "Open the 3D valley" })).toBeVisible();
});

test("home: the photos go on after the visitor comes back to the tab", async ({ page, errors }) => {
  void errors;
  await page.addInitScript(() => {
    let state = "visible";
    Object.defineProperty(document, "visibilityState", { get: () => state });
    (window as unknown as { tab: (s: string) => void }).tab = (s) => (state = s);
  });
  await page.clock.install();
  await page.goto("/en/");
  const photo = (n: number) => page.getByRole("region", { name: "Photos of the valley" }).getByRole("group", { name: `${n} of 7` });
  await page.clock.runFor(1000);
  await page.evaluate(() => (window as unknown as { tab: (s: string) => void }).tab("hidden"));
  await page.clock.runFor(20_000);
  await expect(photo(1)).toHaveAttribute("aria-hidden", "false");
  await page.evaluate(() => (window as unknown as { tab: (s: string) => void }).tab("visible"));
  await page.clock.runFor(8_000);
  await expect(page.locator('[aria-roledescription="slide"][aria-hidden="false"]')).toHaveAttribute("aria-label", "2 of 7");
});
