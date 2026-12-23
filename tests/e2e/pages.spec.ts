import AxeBuilder from "@axe-core/playwright";

import { businesses, places } from "../../src/content";

import { expect, test, trackWrites } from "./fixtures";

test("place page: sources, last check, missing facts, share + QR, nearby, no reviews", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/places/oko-skakavice/");
  await expect(page.getByRole("heading", { level: 1, name: "Oko Skakavice" })).toBeVisible();
  await expect(page.getByText("Checked against published sources (not yet on site)").first()).toBeVisible();
  await expect(page.getByText(/Last checked 10 October 2026/)).toBeVisible();
  await expect(page.getByText("Not yet verified — check locally before you go.").first()).toBeVisible();
  await expect(page.getByRole("img", { name: /QR code linking to/ })).toBeVisible();
  await expect(page.getByText("No reviews yet.")).toBeVisible();
  await expect(page.getByText(/42\.51187, 19\.83479/)).toBeVisible();
  await expect(page.locator('a[href*="openstreetmap.org/?mlat=42.51187"]')).toBeVisible();
});

test("routes separate the waterfall walk from the canyon and give no GPS track", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/hikes/grlja-canyon/");
  await expect(page.getByText("Awaiting verification — don't use this page to navigate.")).toBeVisible();
  await expect(page.getByText("Not a family walk")).toBeVisible();
  await expect(page.getByText("Required — technical activity")).toBeVisible();
  await expect(page.getByText(/No GPS track/)).toBeVisible();
  await page.goto("/en/hikes/vusanje-theth/");
  await expect(page.getByRole("note").filter({ hasText: "Border permission" })).toBeVisible();
  await expect(page.getByText(/reported by Peaks of the Balkans/).first()).toBeVisible();
  // Figures follow the reader's number format and language.
  await page.goto("/sq/hikes/grlja-oko-skakavice-walk/");
  await expect(page.getByText("3,4 km (rrugë rrethore)")).toBeVisible();
  await page.goto("/en/hikes/grlja-oko-skakavice-walk/");
  await expect(page.getByText("3.4 km (loop)")).toBeVisible();
});

test("directory: honest coverage, A–Z, filters and a map", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/stay/");
  await expect(page.getByText(/This directory has just started/)).toBeVisible();
  const names = await page.locator("article h2 a").allTextContents();
  const sorted = [...names].sort((a, b) => new Intl.Collator("en", { sensitivity: "base", ignorePunctuation: true }).compare(a, b));
  expect(names).toEqual(sorted);
  await page.locator('select[data-facet="type"]').selectOption("campsite");
  await expect(page.locator("article")).toHaveCount(businesses.filter((b) => b.categories.includes("campsite")).length);
  await expect(page).toHaveURL(/type=campsite/);
  await page.getByRole("button", { name: "Map", exact: true }).click();
  // The guide's own map, laid flat, over the full width until a listing is chosen.
  const map = page.getByRole("region", { name: "Map of places and listings" });
  await expect(map).toBeVisible();
  const { width } = (await map.boundingBox())!;
  expect(width).toBeGreaterThan(900);
});

test("listing page: links to the business's own site, no contact copied from elsewhere, claim and correct", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/directory/gusinje-tourism-organisation/");
  await expect(page.getByRole("link", { name: "Visit website" })).toHaveAttribute("href", "https://gusinje.travel/");
  await expect(page.getByText("No prices are published here.")).toBeVisible();
  await page.goto("/en/directory/metro-hotel/");
  await expect(page.getByText("Not yet claimed by the business").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /^Call / })).toHaveCount(0);
  await expect(page.locator('a[href^="tel:"], a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Claim this listing" })).toHaveAttribute("href", /type=claim&listing=metro-hotel/);
});

test("the concept page: figures from the content, a way into every part, and no operator named", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/partners/");
  await expect(page.getByRole("heading", { level: 1, name: "A guide your destination can make its own" })).toBeVisible();
  await expect(page.locator("dl > div").filter({ has: page.getByText("Places", { exact: true }) }).locator("dd")).toHaveText(String(places.length));
  for (const [name, path] of [["The valley in 3D", "explore"], ["A valley that explains itself", "valley"], ["A treasure hunt", "hunt"], ["A trip planner", "plan"], ["An editor's overview", "admin"]]) {
    await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute("href", new RegExp(`/en/${path}/$`));
  }
  await expect(page.getByText("Nothing here has been agreed with", { exact: false })).toBeVisible();
  // No contact is shown until one is set (NEXT_PUBLIC_CONTACT_EMAIL).
  await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(0);
  const footer = page.locator("footer");
  await expect(footer.getByText("A concept for a destination guide", { exact: false })).toBeVisible();
  await expect(footer.getByText("Run by", { exact: false })).toHaveCount(0);
});

test("a business from open map data says it isn't checked, links to its own page only and can be claimed", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/directory/moonlight-house/");
  await expect(page.getByText("From open map data — not checked").first()).toBeVisible();
  await expect(page.getByText("Open data · not checked").first()).toBeVisible();
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Claim this listing" }).first()).toHaveAttribute("href", /type=claim&listing=moonlight-house/);
});

test("guides & experiences shows an honest empty state for guides", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/guides-experiences/");
  await expect(page.getByText(/No independent mountain guides or activity providers are listed yet/)).toBeVisible();
});

test("search finds places by any of their names", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/search/?q=Kollata");
  await expect(page.getByRole("link", { name: "Zla Kolata", exact: true })).toBeVisible();
  await page.getByLabel("Search the guide").fill("gerbaja");
  await expect(page.getByRole("link", { name: "Grbaja valley" })).toBeVisible();
  await page.getByLabel("Search the guide").fill("zzzzqqq");
  await expect(page.getByText("No results for “zzzzqqq”.")).toBeVisible();
});

test("travel tips: searchable, with section status and sources", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/travel-tips/");
  // No photo, no empty box: each guide's card carries its own drawn tile.
  await expect(page.locator("article").first().locator("svg").first()).toBeVisible();
  await page.getByLabel("Search travel tips").fill("euro");
  await expect(page.getByRole("link", { name: "Money, connectivity and visitor services" })).toBeVisible();
  await page.goto("/en/travel-tips/safety-and-emergencies/");
  await expect(page.getByText("112 — emergency")).toBeVisible();
  await expect(page.getByText("Checked against sources").first()).toBeVisible();
  await page.goto("/en/travel-tips/seasons-and-packing/");
  await expect(page.getByText("General advice — awaiting local review")).toBeVisible();
});

test("preview forms validate but never send anything", async ({ page, errors }) => {
  void errors;
  const writes = trackWrites(page);
  await page.goto("/en/contribute/?type=correction&page=/places/grlja");
  await expect(page.getByText("Preview only — submissions are not open yet")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Suggest a correction" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Which page? *")).toHaveValue("/places/grlja");
  await expect(page.getByLabel("Your email (to confirm your submission)")).toBeDisabled();
  await page.getByRole("button", { name: "Check form" }).click();
  await expect(page.getByText("This field is required.")).toBeVisible();
  await page.getByLabel("What should change? *").fill("The waterfall viewpoint path is closed after the flood.");
  await page.getByRole("button", { name: "Check form" }).click();
  await expect(page.getByText(/Submissions open soon — nothing has been sent/)).toBeVisible();

  await page.goto("/en/places/grlja/");
  await page.getByRole("button", { name: /Write a review/ }).click();
  await page.getByRole("button", { name: "Check my review" }).click();
  await expect(page.getByText("This field is required.").first()).toBeVisible();
  await page.getByRole("radio", { name: "4 stars" }).check();
  await page.getByLabel("Your review").fill("A short, clear walk to the waterfall from the parking area.");
  await page.getByLabel("When did you visit?").fill("2026-08");
  await page.getByRole("button", { name: "Check my review" }).click();
  await expect(page.getByText(/Nothing has been sent/)).toBeVisible();
  expect(writes).toEqual([]);
});

test("accessibility: no serious axe violations on key pages", async ({ page, errors }) => {
  void errors;
  // Settled colours: entrance fades would be measured half-way through.
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/en/", "/en/places/grlja/", "/en/directory/metro-hotel/", "/en/partners/", "/en/hunt/", "/en/hikes/zla-kolata-from-vusanje/", "/en/plan/", "/sq/travel-tips/getting-here/", "/en/explore/?view=list", "/en/services/", "/cnr/about/history/", "/en/valley/", "/en/films/"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).exclude(".leaflet-container").analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${path}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
    // axe only notes repeated ids "for review", yet they give sections the wrong name.
    const repeated = await page.evaluate(() => [...document.querySelectorAll("[id]")].map((el) => el.id).filter((id, i, all) => all.indexOf(id) !== i));
    expect(repeated.map((id) => `${path}: #${id}`)).toEqual([]);
  }
});

test("search starts with ideas that find something, and says what each result is", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/search/");
  await page.getByRole("button", { name: "Waterfall", exact: true }).click();
  await expect(page).toHaveURL(/q=Waterfall/);
  await expect(page.getByRole("link", { name: "Grlja waterfall", exact: true })).toBeVisible();
  await expect(page.locator("main li").filter({ hasText: "Waterfall · Vusanje" }).first()).toBeVisible();
  await page.goto("/en/search/?q=zzzz");
  await expect(page.getByText("No results for “zzzz”.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Waterfall", exact: true })).toBeVisible();
});

test("facts nobody has checked are named once, not repeated line by line", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/hikes/grlja-oko-skakavice-walk/");
  const missing = page.getByTestId("facts-missing");
  await expect(missing).toContainText("Not yet verified");
  await expect(missing).toContainText("Difficulty");
  await expect(page.locator("main dl").getByText("Not yet verified", { exact: true })).toHaveCount(1);
});
