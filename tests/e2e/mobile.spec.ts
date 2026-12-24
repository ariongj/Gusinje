import { expect, expectVillagesInView, pinPoint, test } from "./fixtures";

const PAGES = ["/en/", "/sq/", "/cnr/", "/en/explore/", "/en/places/", "/en/places/zla-kolata/", "/en/stay/", "/en/directory/metro-hotel/", "/en/hikes/vusanje-theth/", "/en/travel-tips/", "/en/plan/", "/en/contribute/", "/en/partners/", "/cnr/about/", "/en/valley/", "/sq/valley/", "/en/films/", "/en/tours/", "/en/places/grlja/", "/en/directory/caffe-chill/"];

test("no horizontal scrolling at phone width", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  for (const path of PAGES) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("opening the home page does not download the model; scrolling towards it does", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  const model: string[] = [];
  page.on("request", (r) => {
    if (/\/valley\/(land|colours|shape)/.test(r.url())) model.push(r.url());
  });
  await page.goto("/en/", { waitUntil: "networkidle" });
  expect(model).toEqual([]);
  await page.evaluate(() => window.scrollBy({ top: 300, behavior: "instant" }));
  await expect.poll(() => model.length).toBe(3);
});

test("the tab bar's words fit a small phone in every language", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  await page.setViewportSize({ width: 360, height: 740 });
  for (const lang of ["en", "sq", "cnr"]) {
    await page.goto(`/${lang}/places/`);
    const cut = await page.locator('nav a[href$="/plan/"] span, nav a[href$="/stay/"] span, nav a[href$="/hunt/"] span').evaluateAll((els) => els.filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth).map((el) => el.textContent));
    expect(cut, lang).toEqual([]);
  }
});

test("touch: tap a 3D marker, then the panel scrolls into view", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  await page.goto("/en/explore/");
  const { x, y } = await pinPoint(page, "place:vusanje");
  await page.touchscreen.tap(x, y);
  await expect(page.getByTestId("info-panel").getByRole("heading", { name: "Vusanje" })).toBeInViewport();
});

test("the opening view has both villages in it on a phone, in 3D and laid flat", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectVillagesInView(page, "/en/explore/");
  await expectVillagesInView(page, "/en/explore/?view=map");
});

test("guided tour on a phone: \"Next stop\" sits above the tab bar; swipe the card to move on", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/explore/");
  await page.locator('button[data-tour="springs-and-waterfalls"]').tap();
  await page.getByRole("button", { name: "Begin" }).tap();
  const card = page.getByTestId("guide-card");
  await expect(card.getByText("Stop 1 of 6")).toBeVisible();
  // One screen: the model on top, the card below, the big button clear of the tab bar.
  const next = (await card.getByRole("button", { name: /Next stop/ }).boundingBox())!;
  const tabs = (await page.getByRole("navigation", { name: "Quick links" }).boundingBox())!;
  expect(next.y + next.height).toBeLessThanOrEqual(tabs.y);
  expect(next.y).toBeGreaterThan(0);

  // Swipe left: next stop; swipe right: back.
  const box = (await card.boundingBox())!;
  const swipe = async (from: number, to: number) => {
    const y = box.y + 30;
    await card.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: from, clientY: y }] });
    await card.dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: to, clientY: y + 6 }] });
  };
  await swipe(box.x + box.width - 30, box.x + 40);
  await expect(card.getByText("Stop 2 of 6")).toBeVisible();
  await swipe(box.x + 40, box.x + box.width - 30);
  await expect(card.getByText("Stop 1 of 6")).toBeVisible();
});

test("data saver: Explore opens on the map, 3D stays one tap away", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } }));
  await page.goto("/en/explore/");
  await expect(page.locator('button[data-view="map"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("To save data, the map is shown first.")).toBeVisible();
  await page.locator('button[data-view="3d"]').tap();
  await expect(page.locator('button[data-view="3d"]')).toHaveAttribute("aria-pressed", "true");
});

test("touch targets are at least 44px on the Explore page", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  await page.goto("/en/explore/");
  await page.getByRole("button", { name: "Legend & filters" }).tap();
  await expect(page.locator("[data-group]").first()).toBeVisible();
  const controls = page.locator('[data-view], [data-group], [data-rail], nav[aria-label="Places in this view"] button, button[aria-controls="explore-legend"], header a:visible, header button:visible');
  await expect(controls.first()).toBeVisible();
  for (const box of await controls.evaluateAll((els) => els.map((el) => ({ name: el.textContent?.trim() || el.getAttribute("aria-label"), height: el.getBoundingClientRect().height })))) {
    expect(box.height, `${box.name}`).toBeGreaterThanOrEqual(44);
  }
  // The legend is a row of chips under the model on phones.
  const chips = await page.locator("[data-group]").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(new Set(chips.map(Math.round)).size).toBeLessThan(chips.length);
});

test("nothing lies over the map's own buttons on a phone", async ({ page, errors, isMobile }) => {
  void errors;
  test.skip(!isMobile, "phone layout");
  await page.goto("/en/explore/?view=map");
  for (const name of ["Zoom in", "Zoom out", "Show where I am"]) await page.getByRole("button", { name }).click({ trial: true });
  await page.getByRole("button", { name: /Legend & filters/ }).click();
  await expect(page.locator("#explore-legend")).toBeVisible();
});
