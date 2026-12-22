import { expect, test } from "./fixtures";

test("how the valley works: the height line and the ice, by keyboard as well", async ({ page, errors }) => {
  void errors;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/valley/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How the valley works");
  await expect(page.locator('[data-status="live"]')).toHaveCount(1, { timeout: 30_000 });
  const lab = page.getByRole("region", { name: "How the valley works" });

  // The height line: arrow keys move it, the share of land above follows, a place sets it.
  const line = lab.getByRole("slider", { name: "Height of the line" });
  await line.focus();
  await page.keyboard.press("ArrowRight");
  await expect(lab.getByText("1,410 m", { exact: true })).toBeVisible();
  const share = lab.getByText(/% of the land you see lies higher than this/);
  await page.keyboard.press("Home");
  await expect(share).toHaveText(/^9\d%/);
  await lab.getByRole("button", { name: "Zla Kolata" }).click();
  await expect(share).toHaveText(/^<1%/);

  // The ice: each stage says what the study found.
  await lab.getByRole("button", { name: "The ice" }).click();
  await expect(lab.getByText(/12\.5 km long and covers 20 km²/)).toBeVisible();
  await lab.getByRole("radio", { name: "At its longest" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(lab.getByText(/on average, at about 1,350 m/)).toBeVisible();

});

test("how the valley works: the year of the water, and the sun on any day", async ({ page, errors }) => {
  void errors;
  // The controls and the words beside them, not the gliding: that would only slow this down.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/valley/#water");
  const lab = page.getByRole("region", { name: "How the valley works" });
  await expect(lab.getByRole("button", { name: "The water" })).toHaveAttribute("aria-pressed", "true");
  await lab.getByRole("radio", { name: "Late summer" }).check();
  await expect(lab.getByText(/walk across a meadow/)).toBeVisible();

  // The sun on the shortest and the longest day, and at one moment.
  await lab.getByRole("button", { name: "The sun" }).click();
  await expect(lab.getByRole("row", { name: /Gusinje 8:45 14:10/ })).toBeVisible();
  await lab.getByRole("radio", { name: "Longest day" }).check();
  await expect(lab.getByRole("row", { name: /Gusinje 5:35 19:40/ })).toBeVisible();
  const vusanje = lab.getByRole("row", { name: /Vusanje/ });
  await lab.getByRole("slider", { name: "Time of day" }).fill("360");
  await expect(vusanje).not.toHaveAttribute("data-lit", "");
  await lab.getByRole("slider", { name: "Time of day" }).fill("720");
  await expect(vusanje).toHaveAttribute("data-lit", "");

  // Play moves the sun by itself and can be stopped.
  const time = lab.getByRole("slider", { name: "Time of day" });
  await lab.getByRole("button", { name: "Play" }).click();
  await expect.poll(async () => Number(await time.inputValue())).toBeGreaterThan(720);
  await lab.getByRole("button", { name: "Pause" }).click();
  await expect(lab.getByRole("button", { name: "Play" })).toBeVisible();
  const stopped = await time.inputValue();
  await page.waitForTimeout(400);
  expect(await time.inputValue()).toBe(stopped);
});

test("how the valley works: the explanations lead back to the model and out to the places", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/valley/");
  const ice = page.locator("section", { has: page.getByRole("heading", { level: 2, name: "The ice" }) });
  await expect(ice.getByRole("link", { name: /Pleistocene glacial relief/ })).toHaveAttribute("href", "https://doi.org/10.1016/j.quaint.2008.04.006");
  await expect(ice.getByRole("link", { name: "Ropojana valley", exact: true })).toHaveAttribute("href", /\/en\/places\/ropojana\/$/);
  await ice.getByRole("link", { name: "Show it on the model" }).click();
  await expect(page.getByRole("button", { name: "The ice" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#model")).toBeInViewport();
});

test("how the valley works: dragging turns the model, the buttons do too, and the page still scrolls", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/valley/");
  await expect(page.locator('[data-status="live"]')).toHaveCount(1, { timeout: 30_000 });
  const label = page.locator('[data-status="live"] span', { hasText: /^Gusinje/ }).first();
  const where = () => label.evaluate((el: HTMLElement) => el.style.transform);
  await expect.poll(where).toMatch(/^translate\(\d/);
  let before = await where();
  await page.getByRole("button", { name: "Turn right" }).click();
  await expect.poll(where).not.toBe(before);
  before = await where();
  await page.mouse.move(1000, 600);
  await page.mouse.down();
  await page.mouse.move(800, 600, { steps: 4 });
  await page.mouse.up();
  await expect.poll(where).not.toBe(before);
  // A wheel over the model scrolls the page as anywhere else.
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
});
