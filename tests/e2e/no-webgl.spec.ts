import { expect, test } from "./fixtures";

// A browser with WebGL switched off.
test.use({ launchOptions: { args: ["--disable-webgl", "--disable-3d-apis", "--disable-gpu"], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined } });

test("explorer falls back to the map with the same places, and tours run on the map with photos", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/explore/");
  await expect(page.getByText(/3D isn't available here/)).toBeVisible();
  await expect(page.locator('[data-view="3d"]')).toBeDisabled();
  await expect(page.locator('[data-view="map"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator('.leaflet-marker-icon[data-key="place:gusinje"]')).toBeVisible();
  await page.locator('button[data-tour="valley-highlights"]').click();
  await page.getByRole("button", { name: "Begin" }).click();
  await page.getByRole("button", { name: "Next stop" }).click();
  const card = page.getByTestId("guide-card");
  await expect(card.getByRole("heading", { name: "Gusinje" })).toBeVisible();
  await expect(card.locator("figure img")).toBeVisible();
});

test("the valley's story and its page explain themselves with pictures", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/");
  const story = page.getByRole("region", { name: "How the mountains made this valley" });
  await story.scrollIntoViewIfNeeded();
  await expect(story.locator('[data-status="still"]')).toHaveCount(1);
  await story.getByRole("link", { name: "A lake that comes and goes" }).click();
  // The picture behind the text is the lake's own.
  await expect(story.getByRole("img", { name: /Model of the valley/ })).toHaveAttribute("src", /stills\/lake\.webp$/);
  await expect(story.getByText("By August or September it is a meadow.", { exact: false })).toBeVisible();

  await page.goto("/en/valley/#sun");
  await expect(page.getByText(/The moving model can't be drawn/)).toBeVisible();
  await expect(page.getByRole("row", { name: /Vusanje 9:35 14:30/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Turn left" })).toHaveCount(0);
});
