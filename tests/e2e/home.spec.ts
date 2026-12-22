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

test("home: the valley's story follows the reader, and every chapter names its place", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/");
  const story = page.getByRole("region", { name: "How the mountains made this valley" });
  await story.scrollIntoViewIfNeeded();
  await expect(story.locator('[data-status="live"]')).toHaveCount(1, { timeout: 30_000 });
  await expect(story.getByRole("img", { name: /Model of the valley/ })).toBeVisible();

  // The list of chapters goes to each; the figure on the card follows the page.
  await story.getByRole("link", { name: "A river of ice" }).click();
  const ice = story.locator("#story-ice");
  await expect(ice).toHaveAttribute("data-active", "");
  await expect(ice.getByRole("link", { name: "See Ropojana valley" })).toHaveAttribute("href", /\/en\/places\/ropojana\/$/);
  const figure = ice.locator("[data-figure]");
  await expect(figure).toHaveText(/^\d+\.\d km$/);
  await page.evaluate(() => {
    const box = document.querySelector("#story-ice")!.getBoundingClientRect();
    window.scrollBy({ top: box.top + box.height * 0.82 - window.innerHeight / 2, behavior: "instant" });
  });
  await expect(figure).toHaveText("12.5 km");
  await expect(story.getByRole("link", { name: "Open the model" })).toHaveAttribute("href", /\/en\/valley\/$/);

  // Skipping lands after it, on the hunt.
  await page.evaluate(() => document.querySelector("#story")!.scrollIntoView());
  await story.getByRole("link", { name: "Skip the story" }).click();
  await expect(page.locator("#hunt")).toBeInViewport();
});

test("home: the story can be read without scripts, and its figures agree with the words", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/en/");
  for (const [id, figure, words] of [["heights", "2,530 m", "reaches 2,534"], ["ice", "12.5 km", "12.5 kilometres"], ["lake", "Full", "gathers into a lake in early summer"]]) {
    const card = page.locator(`#story-${id}`);
    await expect(card.locator("[data-figure]")).toHaveText(figure);
    await expect(card.getByText(words, { exact: false })).toBeVisible();
  }
  await context.close();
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

test("home: at rest the page asks nothing of the processor, even with the compass in view", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/");
  const compass = page.getByTestId("compass-picker");
  await compass.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const layouts = async () => (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === "LayoutCount")!.value;
  const before = await layouts();
  await page.waitForTimeout(1000);
  // (It was 60 a second while the needle was part of the drawing.)
  expect((await layouts()) - before).toBeLessThan(8);

  // The needle still turns, and stops where the place lies.
  await compass.getByRole("button", { name: "Spin the compass" }).click();
  await expect(compass.getByRole("button", { name: "Spin again" })).toBeVisible({ timeout: 10_000 });
  await expect(compass.getByRole("article")).toBeVisible();
});
