import type { Locator, Page } from "@playwright/test";

import { expect, expectVillagesInView, pinPoint, test, trackWrites } from "./fixtures";

// The 3D map draws with software WebGL on CI runners, where a test that walks
// through several views can take a minute and a half; these get four times the
// usual time.
test.describe.configure({ timeout: 180_000 });

/** Tours go one stop at a time until the visitor presses play: the first stop, waiting. */
async function atFirstStop(card: Locator) {
  await expect(card.getByText(/^Stop 1 of \d+$/)).toBeVisible();
  await expect(card.getByRole("button", { name: "Play the tour" })).toBeVisible();
}

test.describe("Explore: 3D, map and list share the same records", () => {
  test("3D map renders markers at sourced positions; selecting one opens the info panel", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/");
    await expect(page.getByRole("region", { name: "Map of places and listings" })).toBeVisible();
    // Places without a verified location are listed, never placed on the map.
    await expect(page.locator('button[data-key="place:volusnica"]')).toHaveCount(0);
    // The map draws its pins; each also has a button in the map's place list, for keyboards and screen readers.
    const pin = page.getByRole("list", { name: "Places on the map" }).locator('button[data-key="place:grlja"]');
    await expect(pin).toBeAttached({ timeout: 20_000 });
    await pin.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByTestId("info-panel");
    await expect(panel.getByRole("heading", { name: "Grlja waterfall" })).toBeVisible();
    await expect(pin).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByText("Mapped point")).toBeVisible();
    await expect(page).toHaveURL(/place=grlja/);
    await panel.getByRole("link", { name: "Open page" }).click();
    await expect(page).toHaveURL(/\/en\/places\/grlja\/$/);
  });

  test("the opening view has both villages in it, in 3D and laid flat", async ({ page, errors }) => {
    void errors;
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expectVillagesInView(page, "/en/explore/");
    await expectVillagesInView(page, "/en/explore/?view=map");
    // A low window, such as a small laptop's.
    await page.setViewportSize({ width: 1200, height: 720 });
    await expectVillagesInView(page, "/en/explore/");
  });

  test("full-screen view: the place strip gives each place its own view; previous / next step through them", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/");
    const rail = page.getByRole("navigation", { name: "Places in this view" });
    const gusinje = rail.locator('[data-rail="place:gusinje"]');
    await expect(gusinje).toBeVisible({ timeout: 20_000 });
    // The view fills the screen: the strip sits at the bottom of the window.
    const box = await rail.boundingBox();
    expect(box!.y + box!.height).toBeGreaterThan(page.viewportSize()!.height - 40);

    await gusinje.click();
    const panel = page.getByTestId("info-panel");
    await expect(panel.getByRole("heading", { name: "Gusinje" })).toBeVisible();
    await expect(gusinje).toHaveAttribute("aria-current", "true");
    const order = await rail.locator("[data-rail]").evaluateAll((els) => els.map((el) => el.getAttribute("data-rail")));
    const index = order.indexOf("place:gusinje");
    await expect(panel.getByText(`${index + 1} of ${order.length}`)).toBeVisible();
    await expect(page.locator('button[data-key="place:gusinje"]')).toHaveAttribute("aria-pressed", "true");

    // Next goes to the next place along the strip (further up the valley).
    await panel.getByRole("button", { name: "Next place" }).click();
    await expect(rail.locator(`[data-rail="${order[index + 1]}"]`)).toHaveAttribute("aria-current", "true");
    await rail.getByRole("button", { name: "Previous place" }).click();
    await expect(panel.getByRole("heading", { name: "Gusinje" })).toBeVisible();
  });

  test("legend filters hide a category in every view", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/?view=list");
    await expect(page.locator('li[data-key="place:grlja"]')).toBeVisible();
    await page.locator('button[data-group="water"]').click();
    await expect(page.locator('button[data-group="water"]')).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator('li[data-key="place:grlja"]')).toHaveCount(0);
    await expect(page).toHaveURL(/groups=/);
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.locator('li[data-key="place:grlja"]')).toBeVisible();
  });

  test("text filter works across languages and alternate names", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/?view=list");
    await page.getByPlaceholder("Filter by name…").fill("vuthaj");
    await expect(page.locator('li[data-key="place:vusanje"]')).toBeVisible();
    await expect(page.locator('li[data-key="place:grlja"]')).toHaveCount(0);
    await page.getByPlaceholder("Filter by name…").fill("alipasini");
    await expect(page.locator('li[data-key="place:ali-pashas-springs"]')).toBeVisible();
  });

  test("list → map keeps the selection and highlights its marker", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/?view=list");
    await page.locator('li[data-key="place:ali-pashas-springs"]').getByRole("button", { name: "Show on map" }).click();
    await expect(page.locator('[data-view="map"]')).toHaveAttribute("aria-pressed", "true");
    const marker = page.locator('button[data-key="place:ali-pashas-springs"]');
    await expect(marker).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("info-panel").getByRole("heading", { name: "Ali Pasha's Springs" })).toBeVisible();
    // Map tiles are blocked in tests: the map says so but keeps working.
    await expect(page.getByText("The map background couldn't load")).toBeVisible();
    // The legend starts closed; it says what the map leaves out.
    await page.getByRole("button", { name: "Legend & filters" }).click();
    await expect(page.getByText(/no verified location yet/)).toBeVisible();
  });

  test("deep link selects a listing and says where it comes from", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/?view=map&listing=moonlight-house");
    const panel = page.getByTestId("info-panel");
    await expect(panel.getByRole("heading", { name: "Moonlight House" })).toBeVisible();
    await expect(panel.getByText("From open map data: name, type and position only.", { exact: false })).toBeVisible();
    await expect(panel.getByText("Open data · not checked", { exact: true }).first()).toBeVisible();
    await expect(page.locator('button[data-key="business:moonlight-house"]')).toHaveAttribute("aria-pressed", "true");
  });

  test("a mouse click on a 3D marker selects that marker, not its neighbour", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/");
    const { x, y } = await pinPoint(page, "place:oko-skakavice");
    await page.mouse.click(x, y);
    await expect(page.getByTestId("info-panel").getByRole("heading", { name: "Oko Skakavice" })).toBeVisible();
  });

  test("map markers are reachable by keyboard", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/?view=map");
    const marker = page.locator('button[data-key="place:oko-skakavice"]');
    await expect(marker).toBeVisible();
    await marker.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("info-panel").getByRole("heading", { name: "Oko Skakavice" })).toBeVisible();
  });
});

test.describe("Virtual tours", () => {
  // Camera moves are instant: flights are covered by the place-strip test, and
  // with software WebGL each one would hold up the clicks that follow.
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("intro, progress, previous/next, pause, restart and exit", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/");
    await page.locator('button[data-tour="springs-and-waterfalls"]').click();
    const intro = page.getByRole("dialog", { name: "Springs and waterfalls" });
    await expect(intro).toBeVisible();
    await expect(intro.getByText("not a walking or driving route")).toBeVisible();
    // The map's own tip waits until no tour is open.
    await expect(page.locator(".maplibregl-map")).toBeVisible();
    await expect(page.getByText("Drag to move, turn and tilt", { exact: false })).toHaveCount(0);
    // Started from the list below the map: the page comes back up so the whole map is in view.
    await expect
      .poll(() =>
        page.getByTestId("explore-stage").evaluate((el) => {
          const { top, bottom } = el.getBoundingClientRect();
          const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
          return top >= header - 1 && bottom <= window.innerHeight + 1;
        }),
      )
      .toBe(true);
    await expect(intro.getByRole("button", { name: "Begin" })).toBeFocused();
    await intro.getByRole("button", { name: "Begin" }).click();

    const card = page.getByTestId("guide-card");
    await atFirstStop(card);
    await card.getByRole("button", { name: "Next stop" }).click();
    await expect(card.getByText("Stop 2 of 6")).toBeVisible();
    await expect(card.getByRole("heading", { name: "Ali Pasha's Springs" })).toBeVisible();
    await expect(page.locator('button[data-key="place:ali-pashas-springs"]')).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("ArrowRight");
    await expect(card.getByText("Stop 3 of 6")).toBeVisible();
    await card.getByRole("button", { name: "Previous stop" }).click();
    await expect(card.getByText("Stop 2 of 6")).toBeVisible();
    // Play moves on by itself; stopping keeps the stop.
    await card.getByRole("button", { name: "Play the tour" }).click();
    await card.getByRole("button", { name: "Stop playing" }).click();
    await expect(card.getByRole("button", { name: "Play the tour" })).toBeVisible();
    await card.getByRole("button", { name: "Restart" }).click();
    await expect(card.getByText("Stop 1 of 6")).toBeVisible();
    await expect(card.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    await card.getByRole("button", { name: "Exit tour" }).click();
    await expect(card).toHaveCount(0);
  });

  test("the voice reads each stop, also one step at a time; pausing holds it", async ({ page, errors }) => {
    void errors;
    // A stand-in voice that notes what it is asked to read, a sentence every 20 ms.
    await page.addInitScript(() => {
      const said: string[] = [];
      let queue: { text: string; onend?: () => void }[] = [];
      let paused = false;
      setInterval(() => {
        const next = !paused && queue.shift();
        if (!next) return;
        said.push(next.text);
        next.onend?.();
      }, 20);
      const voices = [{ lang: "en-GB", name: "Test", localService: true }];
      const synth = { getVoices: () => voices, addEventListener() {}, removeEventListener() {}, speak: (u: { text: string }) => queue.push(u), cancel: () => (queue = []), pause: () => (paused = true), resume: () => (paused = false) };
      Object.defineProperty(window, "speechSynthesis", { value: synth });
      Object.assign(window, { said, SpeechSynthesisUtterance: function (this: { text: string }, text: string) { this.text = text; } });
    });
    const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said.join(" "));
    // Asked for with the list, a tour still opens on the map.
    await page.goto("/en/explore/?view=list&tour=springs-and-waterfalls");
    await page.getByRole("button", { name: "Begin" }).click();
    const card = page.getByTestId("guide-card");
    await atFirstStop(card);
    await card.getByRole("button", { name: "Voice" }).click();
    // (Generous waits: without a graphics chip the map can hold the page for seconds while it flies.)
    await expect.poll(said, { timeout: 20_000 }).toContain("Welcome to the valley");
    await card.getByRole("button", { name: "Next stop" }).click();
    await expect(card.getByText("Stop 2 of 6")).toBeVisible({ timeout: 20_000 });
    await expect.poll(said, { timeout: 20_000 }).toContain("Ali Pasha's Springs");
    // Reading by hand waits for the visitor; playing goes on by itself.
    await expect(card.getByText("Stop 2 of 6")).toBeVisible();
    await card.getByRole("button", { name: "Play the tour" }).click();
    await expect.poll(said, { timeout: 20_000 }).toContain("Grlja waterfall");
  });

  test("tour deep link opens the introduction; text version lists every stop", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/explore/?tour=mountain-landscapes");
    await expect(page.getByRole("dialog", { name: "Mountain landscapes" })).toBeVisible();
    await page.goto("/en/tours/mountain-landscapes/");
    await expect(page.getByText("Stop 7 of 7")).toBeVisible();
  });
});


test.describe("Journeys", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a trip plan flies day by day on the map, and its page links to it", async ({ page, errors }) => {
    void errors;
    await page.goto("/en/plan/itineraries/weekend-in-the-prokletije/");
    await page.getByRole("link", { name: "Fly this journey in 3D" }).click();
    const intro = page.getByRole("dialog", { name: "A weekend in the Prokletije" });
    await expect(intro).toBeVisible();
    await intro.getByRole("button", { name: "Begin" }).click();
    const card = page.getByTestId("guide-card");
    await atFirstStop(card);
    await card.getByRole("button", { name: "Next stop" }).click();
    await expect(card.getByText(/Stop 2 of \d+/)).toBeVisible();
    await expect(card.getByText("Day 1", { exact: false }).first()).toBeVisible();
    await expect(card.getByRole("heading", { name: "Gusinje" })).toBeVisible();
  });
});

// A flat terrain tile at 1,000 m (terrarium encoding: red 131, green 232).
const FLAT_1000M = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAIAAADTED8xAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAB/klEQVR42u3TQQ0AAAgDsXnHLDL2xwJNquCSy2zgLQkwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADIABVMAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABMIAEGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAbAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHgKAqmFUbhKHd7AAAAAElFTkSuQmCC",
  "base64",
);

test.describe("Map tools", () => {
  test("photo card on hover, compass and orbit, and the ground's height from elevation data", async ({ page, errors }) => {
    void errors;
    await page.route(/elevation-tiles-prod/, (route) => route.fulfill({ status: 200, contentType: "image/png", body: FLAT_1000M }));
    await page.goto("/en/explore/");
    // A photo card on hover. Heights that arrive late lift the ground, and the pin with it:
    // follow it, as a hand on a mouse would.
    const preview = page.locator('.maplibregl-popup [data-part="preview"]');
    await expect(async () => {
      const { x, y } = await pinPoint(page, "place:ali-pashas-springs");
      await page.mouse.move(x - 60, y - 60);
      await page.mouse.move(x, y, { steps: 3 });
      // One look at what lies under the mouse redraws the scene: seconds without a graphics chip.
      await expect(preview).toBeVisible({ timeout: 25_000 });
    }).toPass({ timeout: 100_000 });
    await expect(preview).toContainText("Spring");

    // A mouse that comes to rest while the map still moves gets its card once the map stands still.
    await page.mouse.move(5, 5);
    await expect(preview).toHaveCount(0);
    const { x, y } = await pinPoint(page, "place:ali-pashas-springs");
    await page.evaluate(
      ([x, y]) => {
        const map = (window as unknown as { __valleyMap: { getCenter(): unknown; easeTo(to: object): void } }).__valleyMap;
        map.easeTo({ center: map.getCenter(), duration: 700 });
        document.querySelector(".maplibregl-canvas")!.dispatchEvent(new MouseEvent("mousemove", { clientX: x, clientY: y, bubbles: true }));
      },
      [x, y],
    );
    await expect(preview).toContainText("Spring", { timeout: 30_000 });

    // Orbit on, then any touch of the map turns it off; the compass faces north.
    const orbit = page.getByRole("button", { name: "Circle around this view" });
    await orbit.click();
    await expect(orbit).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Face north" }).click();
    await expect(orbit).toHaveAttribute("aria-pressed", "false");

    // Tap the ground: about 1,000 m here (the drawing's ×1.35 height is taken out).
    const stage = page.getByTestId("explore-stage");
    const box = (await stage.boundingBox())!;
    // (Open slopes on the left, away from any pin: a tap near a pin picks the place.)
    await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.55);
    await page.mouse.click(box.x + box.width * 0.15, box.y + box.height * 0.55);
    await expect(page.locator(".maplibregl-popup")).toContainText("≈ 1,000 m above sea level");
  });
});

test("first visit through a link to a place: the camera goes in and stays there", async ({ page, errors }) => {
  void errors;
  // A phone, and heights that arrive late, as on a slow connection: the opening flight is then due after the place's own.
  await page.setViewportSize({ width: 390, height: 780 });
  await page.route(/elevation-tiles-prod/, async (route) => {
    await new Promise((go) => setTimeout(go, 4000));
    await route.fulfill({ status: 200, contentType: "image/png", body: FLAT_1000M }).catch(() => {});
  });
  await page.goto("/en/explore/?place=grlja");
  const zoom = () => page.evaluate(() => (window as unknown as { __valleyMap?: { getZoom(): number } }).__valleyMap?.getZoom() ?? 0);
  // (From 11.5 over the whole valley to 14, where the satellite's picture is still sharp.)
  await expect.poll(zoom, { timeout: 20_000 }).toBeGreaterThan(13.9);
  // The opening flight over the mountains must not pull it back out afterwards.
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(600);
    expect(await zoom()).toBeGreaterThan(13.9);
  }
  // The place stands in the open between the buttons and its card, with room for its name above it.
  const pin = await page.evaluate(() => {
    const map = (window as unknown as { __valleyMap: { getCenter(): unknown; project(at: unknown): { y: number }; getContainer(): HTMLElement } }).__valleyMap;
    return map.project(map.getCenter()).y + map.getContainer().getBoundingClientRect().top;
  });
  const button = (await page.getByRole("button", { name: "Show the whole valley" }).boundingBox())!;
  const card = (await page.getByRole("heading", { name: "Grlja waterfall" }).boundingBox())!;
  expect(pin).toBeGreaterThan(button.y + button.height + 36);
  expect(pin).toBeLessThan(card.y - 40);
  // The tip on moving the map waits its turn: it would cover the place.
  await expect(page.getByText("Drag to move, turn and tilt", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Show the whole valley" }).click();
  await expect(page.getByText("Drag to move, turn and tilt", { exact: false })).toBeVisible();
});

test("the map never waits for the graphics chip while the mouse or the camera moves", async ({ page, errors }) => {
  void errors;
  // Reading back from the graphics chip holds everything up. It is fine for a tap, never per picture.
  await page.addInitScript(() => {
    const w = window as unknown as { __reads: number };
    w.__reads = 0;
    const read = WebGL2RenderingContext.prototype.readPixels as (...args: unknown[]) => void;
    WebGL2RenderingContext.prototype.readPixels = function (this: WebGL2RenderingContext, ...args: unknown[]) {
      w.__reads += 1;
      read.apply(this, args);
    } as typeof WebGL2RenderingContext.prototype.readPixels;
  });
  await page.route(/elevation-tiles-prod/, (route) => route.fulfill({ status: 200, contentType: "image/png", body: FLAT_1000M }));
  await page.goto("/en/explore/");
  const { x, y } = await pinPoint(page, "place:grlja");
  const reads = () => page.evaluate(() => (window as unknown as { __reads: number }).__reads);
  // Twenty moves at once, so a slow test machine can't turn them into twenty rests.
  const moving = await page.evaluate(
    ([x, y]) => {
      const w = window as unknown as { __reads: number };
      const before = w.__reads;
      const canvas = document.querySelector(".maplibregl-canvas")!;
      for (let i = 0; i < 20; i++) canvas.dispatchEvent(new MouseEvent("mousemove", { clientX: x - 200 + i * 6, clientY: y - 120 + i * 3, bubbles: true }));
      canvas.dispatchEvent(new MouseEvent("mouseleave"));
      return w.__reads - before;
    },
    [x, y],
  );
  expect(moving, "moving the mouse").toBe(0);
  const before = await reads();
  await page.getByRole("navigation", { name: "Places in this view" }).getByRole("button", { name: /Zla Kolata/ }).click();
  await page.waitForTimeout(2500);
  expect((await reads()) - before, "flying to a place").toBeLessThan(3);
});

test.describe("Show where I am", () => {
  test("the position is drawn on this screen only; inside the valley the map flies there", async ({ page, context, errors }) => {
    void errors;
    const writes = trackWrites(page);
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 42.5294, longitude: 19.8403, accuracy: 30 });
    await page.goto("/en/explore/");
    await page.getByRole("button", { name: "Show where I am" }).click();
    // The note stays while the position is shown (the first fix can take a moment on a slow machine).
    await expect(page.getByText("shown on this screen only")).toBeVisible({ timeout: 30_000 });
    const stop = page.getByRole("button", { name: "Stop showing where I am" });
    await expect(stop).toHaveAttribute("aria-pressed", "true");
    type Probe = { getCenter(): { lng: number; lat: number }; getSource(id: string): { getData(): Promise<{ features: unknown[] }> } };
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __valleyMap: Probe }).__valleyMap.getCenter()), { timeout: 60_000 })
      .toMatchObject({ lng: expect.closeTo(19.8403, 2), lat: expect.closeTo(42.5294, 2) });
    const dots = () => page.evaluate(async () => (await (window as unknown as { __valleyMap: Probe }).__valleyMap.getSource("guide-me").getData()).features.length);
    expect(await dots()).toBe(1);

    // Off again: the dot goes.
    await stop.click();
    await expect(page.getByRole("button", { name: "Show where I am" })).toHaveAttribute("aria-pressed", "false");
    expect(await dots()).toBe(0);

    // Far from the valley: a note, and the map stays put.
    await context.setGeolocation({ latitude: 42.4304, longitude: 19.2594 });
    await page.getByRole("button", { name: "Show where I am" }).click();
    await expect(page.getByText("You're outside the valley")).toBeVisible({ timeout: 30_000 });
    expect(writes, "the position is never sent").toEqual([]);
  });
});

test("useful services and history pages: sourced, with tap-to-call emergency numbers", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/services/");
  await expect(page.getByRole("heading", { level: 1, name: "Useful services" })).toBeVisible();
  await expect(page.locator('a[href="tel:112"]')).toBeVisible();
  await expect(page.getByText("Čaršijska 62, Gusinje")).toBeVisible();
  await page.goto("/en/about/history/");
  await expect(page.getByRole("heading", { level: 1, name: "History & culture" })).toBeVisible();
  await expect(page.getByText("Accounts of this period differ sharply")).toBeVisible();
});

test("the 3D map wears the season: today's first, another by button or link, or the drawn map", async ({ page, errors }) => {
  void errors;
  await page.emulateMedia({ reducedMotion: "reduce" });
  // It is October.
  await page.addInitScript(() => {
    Date.prototype.getMonth = () => 9;
  });
  const layers = () =>
    page.evaluate(() =>
      ((window as unknown as { __valleyMap?: { getStyle(): { layers: { id: string }[] } } }).__valleyMap?.getStyle()?.layers ?? []).map((l) => l.id).filter((id) => id.startsWith("season-")),
    );
  await page.goto("/en/explore/");
  const ground = page.getByRole("group", { name: "What the ground looks like" });
  await expect(ground.getByRole("button", { name: "Autumn" })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
  await expect.poll(layers, { timeout: 40_000 }).toEqual(["season-autumn-wide", "season-autumn-near"]);

  await ground.getByRole("button", { name: "Winter" }).click();
  await expect(page).toHaveURL(/season=winter/);
  await expect.poll(layers, { timeout: 40_000 }).toEqual(["season-winter-wide", "season-winter-near"]);

  await ground.getByRole("button", { name: "Drawn" }).click();
  await expect(page).toHaveURL(/season=drawn/);
  await expect.poll(layers, { timeout: 40_000 }).toEqual([]);

  // The flat map stays drawn unless asked.
  await page.goto("/en/explore/?view=map");
  await expect(ground.getByRole("button", { name: "Drawn" })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
});

test("a season that can't be fetched: the ground keeps the one it had, and the buttons say so", async ({ page, errors }) => {
  void errors;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(/\/tiles\/autumn\//, (route) => route.abort());
  const ground = page.getByRole("group", { name: "What the ground looks like" });
  const showing = () =>
    page.evaluate(() => {
      const map = (window as unknown as { __valleyMap?: { getStyle(): { layers: { id: string }[] }; getPaintProperty(id: string, name: string): unknown } }).__valleyMap;
      return (map?.getStyle()?.layers ?? []).map((l) => l.id).filter((id) => id.startsWith("season-") && map!.getPaintProperty(id, "raster-opacity") !== 0);
    });
  await page.goto("/en/explore/?season=summer");
  await expect.poll(showing, { timeout: 40_000 }).toEqual(["season-summer-wide", "season-summer-near"]);

  await ground.getByRole("button", { name: "Autumn" }).click();
  await expect(ground.getByRole("button", { name: "Summer" })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
  await expect(page.getByText("The map background couldn't load", { exact: false })).toBeVisible();
  await expect.poll(showing, { timeout: 20_000 }).toEqual(["season-summer-wide", "season-summer-near"]);
});

/** The view as it stands: its tilt, the height it aims at, and the ground's height there. */
const viewOf = (page: Page) =>
  page.evaluate(() => {
    type Map = { getPitch(): number; getCenterElevation(): number; getCenter(): unknown; queryTerrainElevation(at: unknown): number | null; isMoving(): boolean };
    const map = (window as unknown as { __valleyMap: Map }).__valleyMap;
    return { pitch: map.getPitch(), aims: map.getCenterElevation(), ground: map.queryTerrainElevation(map.getCenter()) ?? 0 };
  });

test("zoomed in with the buttons, laid flat and raised again, the map still stands on its mountains", async ({ page, errors }) => {
  void errors;
  // The ground comes from the network again at the switch, later than the camera is there.
  await page.route(/elevation-tiles-prod/, async (route) => {
    await new Promise((done) => setTimeout(done, 1200));
    await route.fulfill({ status: 200, contentType: "image/png", body: FLAT_1000M }).catch(() => {});
  });
  await page.goto("/en/explore/?place=vusanje&season=drawn");
  await expect.poll(() => viewOf(page).then((v) => v.ground, () => 0), { timeout: 60_000 }).toBeGreaterThan(800);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.waitForTimeout(1500);
  await page.locator('button[data-view="map"]').click();
  await expect.poll(() => viewOf(page).then((v) => v.pitch), { timeout: 30_000 }).toBeLessThan(1);
  await page.locator('button[data-view="3d"]').click();
  await expect
    .poll(async () => {
      const { pitch, aims, ground } = await viewOf(page);
      return ground > 800 && Math.abs(aims - ground) < 60 && pitch > 50;
    }, { timeout: 45_000 })
    .toBe(true);
});

test.describe("With reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("a picked place is seen from the side, as in the flight, not from straight above", async ({ page, errors }) => {
    void errors;
    await page.route(/elevation-tiles-prod/, (route) => route.fulfill({ status: 200, contentType: "image/png", body: FLAT_1000M }));
    await page.goto("/en/explore/");
    await expect.poll(() => viewOf(page).then((v) => v.ground, () => 0), { timeout: 60_000 }).toBeGreaterThan(800);
    await page.locator('[data-rail="place:vusanje"]').click();
    await expect.poll(() => viewOf(page).then((v) => v.pitch > 50 && Math.abs(v.aims - v.ground) < 60), { timeout: 30_000 }).toBe(true);
  });
});

test("the 3D ground is set up once; without a graphics chip it is drawn in half-size pictures, with one in full", async ({ page, errors }) => {
  void errors;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    // Every painter of the ground's pictures the map ever makes.
    type Painter = { pool: { _tileSize: number; _objects: unknown[] } };
    const w = window as unknown as { __valleyMap?: { painter: { renderToTexture: Painter | null } }; __painters: Painter[] };
    w.__painters = [];
    let map: typeof w.__valleyMap;
    Object.defineProperty(w, "__valleyMap", {
      get: () => map,
      set: (made: NonNullable<typeof map>) => {
        map = made;
        let now = made.painter.renderToTexture;
        if (now) w.__painters.push(now);
        Object.defineProperty(made.painter, "renderToTexture", {
          get: () => now,
          set: (next: Painter | null) => {
            now = next;
            if (next) w.__painters.push(next);
          },
        });
      },
    });
    // A made-up chip, where the address asks for one.
    const read = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (this: WebGL2RenderingContext, name: number) {
      return name === 0x9246 && location.hash === "#chip" ? "A graphics chip" : read.call(this, name);
    };
  });
  // The sizes of the painters that have painted anything.
  const used = () => page.evaluate(() => (window as unknown as { __painters: { pool: { _tileSize: number; _objects: unknown[] } }[] }).__painters.filter((p) => p.pool._objects.length).map((p) => p.pool._tileSize));
  await page.goto("/en/explore/");
  await pinPoint(page, "place:gusinje");
  expect(await used()).toEqual([512]);
  // Flat and back: still in half size.
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await expect.poll(async () => (await used()).slice(1), { timeout: 30_000 }).toEqual([512]);

  await page.goto("about:blank");
  await page.goto("/en/explore/#chip");
  await pinPoint(page, "place:gusinje");
  expect((await used())[0]).toBe(1024);
});

test("quick changes of season, back and forth, end on the last one chosen", async ({ page, errors }) => {
  void errors;
  const ground = page.getByRole("group", { name: "What the ground looks like" });
  const layers = () =>
    page.evaluate(() =>
      ((window as unknown as { __valleyMap?: { getStyle(): { layers: { id: string }[] } } }).__valleyMap?.getStyle()?.layers ?? []).map((l) => l.id).filter((id) => id.startsWith("season-")),
    );
  await page.goto("/en/explore/?season=summer");
  await expect.poll(layers, { timeout: 40_000 }).toEqual(["season-summer-wide", "season-summer-near"]);
  await ground.getByRole("button", { name: "Winter" }).click();
  await expect.poll(layers, { timeout: 40_000 }).toEqual(["season-winter-wide", "season-winter-near"]);
  // Both have been shown now, so each comes at once, faster than the fade.
  await ground.evaluate(async (group) => {
    const press = (name: string) => [...group.querySelectorAll("button")].find((b) => b.textContent?.includes(name))!.click();
    for (const name of ["Summer", "Winter", "Summer"]) {
      press(name);
      await new Promise((done) => setTimeout(done, 300));
    }
  });
  await expect(ground.getByRole("button", { name: "Summer" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(layers, { timeout: 40_000 }).toEqual(["season-summer-wide", "season-summer-near"]);
  // (The fade, and whatever an earlier change might still have wanted to take away.)
  await page.waitForTimeout(3500);
  expect(await layers()).toEqual(["season-summer-wide", "season-summer-near"]);
});

test("what mountains hide is worked out again when ground arrives late: no pin stays behind a slope that is gone", async ({ page, errors }) => {
  void errors;
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The squares of the valley's lower end, with Gusinje, come seconds after the others.
  await page.route(/elevation-tiles-prod/, async (route) => {
    const [z, , y] = route.request().url().match(/(\d+)\/(\d+)\/(\d+)\.png/)!.slice(1).map(Number);
    const south = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 1)) / 2 ** z))) * 180) / Math.PI;
    if (south > 42.53) await new Promise((go) => setTimeout(go, 6000));
    await route.fulfill({ status: 200, contentType: "image/png", body: FLAT_1000M }).catch(() => {});
  });
  // (MapLibre's own note of when it last drew its picture of distances, which decides which pins show.)
  type Handle = {
    on(type: "sourcedata", heard: (e: { sourceId: string; tile?: unknown }) => void): void;
    loaded(): boolean;
    areTilesLoaded(): boolean;
    painter: { terrainFacilitator: { renderTime: number } };
  };
  type Seen = { __valleyMap?: Handle; __ground?: { first: number; last: number } };
  await page.addInitScript(() => {
    const seen = window as unknown as Seen;
    const waiting = setInterval(() => {
      const map = seen.__valleyMap;
      if (!map) return;
      clearInterval(waiting);
      map.on("sourcedata", (e) => {
        if (e.sourceId === "valley-terrain" && e.tile) seen.__ground = { first: seen.__ground?.first ?? Date.now(), last: Date.now() };
      });
    }, 5);
  });
  await page.goto("/en/explore/?season=drawn");
  const ground = () =>
    page.evaluate(() => {
      const { __valleyMap: map, __ground: at } = window as unknown as Seen;
      return map && at && map.loaded() && map.areTilesLoaded() ? { late: at.last - at.first, checked: map.painter.terrainFacilitator.renderTime - at.last } : { late: 0, checked: 0 };
    });
  await expect.poll(async () => (await ground()).late, { timeout: 60_000 }).toBeGreaterThan(4000);
  await expect.poll(async () => (await ground()).checked, { timeout: 20_000 }).toBeGreaterThan(0);
});
