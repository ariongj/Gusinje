import { films } from "../../src/content/films";

import { expect, test } from "./fixtures";

const player = "iframe[src*='youtube-nocookie.com']";

test("films: YouTube is asked for nothing until a film is played; one plays at a time", async ({ page, errors }) => {
  void errors;
  const outside: string[] = [];
  page.on("request", (r) => {
    if (/youtube|ytimg|google/.test(new URL(r.url()).hostname)) outside.push(r.url());
  });
  await page.goto("/en/films/");
  await expect(page.getByRole("heading", { level: 1, name: "Films & photos" })).toBeVisible();
  const programme = page.getByRole("list", { name: "Films" });
  await expect(programme.getByRole("button")).toHaveCount(films.length);
  await page.waitForLoadState("load");
  await expect(page.locator(player)).toHaveCount(0);
  expect(outside).toEqual([]);

  await page.getByRole("button", { name: `Play the film “${films[0].title}”` }).click();
  await expect(page.locator(player)).toHaveAttribute("src", new RegExp(`/embed/${films[0].id}\\?.*autoplay=1`));
  await expect(page.locator(player)).toBeFocused();

  // Another film from the programme takes its place on the same screen.
  await programme.getByRole("button").nth(1).click();
  await expect(page.locator(player)).toHaveCount(1);
  await expect(page.locator(player)).toHaveAttribute("title", films[1].title);
  await expect(programme.getByRole("button").nth(1)).toContainText("Now playing");
  await expect(page.getByRole("link", { name: films[1].channel })).toHaveAttribute("href", films[1].channelUrl);
  expect(outside.every((url) => new URL(url).hostname === "www.youtube-nocookie.com")).toBe(true);
});

test("films: topics narrow the programme; without a connection the screen says why", async ({ page, context, errors }) => {
  void errors;
  await page.goto("/en/films/");
  const water = films.filter((f) => f.topic === "water").length;
  await page.getByRole("group", { name: "Show" }).first().getByRole("button", { name: "Water" }).click();
  await expect(page.getByRole("list", { name: "Films" }).getByRole("button")).toHaveCount(water);
  await context.setOffline(true);
  await page.getByRole("button", { name: /^Play the film/ }).click();
  await expect(page.getByText("Films need an internet connection.")).toBeVisible();
  await expect(page.locator(player)).toHaveCount(0);
  await context.setOffline(false);
});

test("films stand on their places and walks, and starting one stops the other", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/places/vusanje/");
  const section = page.locator("section", { has: page.locator("#films") });
  const play = section.getByRole("button", { name: /^Play the film/ });
  await expect(play).toHaveCount(2);
  await play.first().click();
  await expect(section.locator("li").first().locator(player)).toHaveCount(1);
  await play.first().click();
  await expect(section.locator("li").nth(1).locator(player)).toHaveCount(1);
  await expect(page.locator(player)).toHaveCount(1);

  await page.goto("/en/hikes/vusanje-theth/");
  await expect(page.getByRole("heading", { name: "The walk on film" })).toBeVisible();
});

test("photo wall: a photo opens whole, turns with the arrow keys, and closes where it was opened", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/films/");
  const wall = page.locator("section", { has: page.locator("#photos") });
  const second = wall.getByRole("listitem").nth(1).getByRole("button");
  await second.click();
  const box = page.getByRole("dialog");
  await expect(box).toHaveAccessibleName(/^Photo 2 of \d+$/);
  await expect(box.getByRole("link", { name: "Show on map" })).toHaveAttribute("href", /\/en\/explore\/\?place=/);
  await expect(box.getByText(/^Photo: /)).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(box).toHaveAccessibleName(/^Photo 3 of/);
  await box.getByRole("button", { name: "Previous photo" }).click();
  await expect(box).toHaveAccessibleName(/^Photo 2 of/);
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(second).toBeFocused();
});

test("the year from above: keys, names and play all move the picture on", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/films/");
  const slider = page.getByRole("slider", { name: "Time of year" });
  await slider.scrollIntoViewIfNeeded();
  await expect(slider).toHaveAttribute("aria-valuetext", "Winter, 31 January 2024");
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "Spring, 27 April 2026");
  await page.getByRole("button", { name: "Autumn", exact: true }).click();
  await expect(slider).toHaveAttribute("aria-valuetext", "Autumn, 22 October 2024");
  await expect(slider).toHaveValue("3");
  // Three quick presses are three seasons back, also while the picture is still on its way.
  for (let i = 0; i < 3; i++) await slider.press("ArrowLeft");
  await expect(slider).toHaveValue("0");
  await page.getByRole("button", { name: "Autumn", exact: true }).click();
  await expect(slider).toHaveValue("3");
  // At the end of the year, play starts it again.
  await page.getByRole("button", { name: "Play the year" }).click();
  await expect(slider).toHaveAttribute("aria-valuetext", /^Winter/);
  await expect(slider).toHaveAttribute("aria-valuetext", /^Summer/, { timeout: 30_000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Play the year" })).toBeVisible();
  // The four pictures have arrived, each its own.
  await expect.poll(() => page.locator("img[src*='season-']").evaluateAll((all) => all.filter((x) => (x as HTMLImageElement).naturalWidth > 0).length)).toBe(4);

  await page.goto("/en/travel-tips/seasons-and-packing/");
  await expect(page.getByRole("slider", { name: "Time of year" })).toBeVisible();
});

test("a place through the year: one spot, four days, and the way into the 3D map of that season", async ({ page, errors }) => {
  void errors;
  await page.goto("/en/places/grlja/");
  const year = page.locator("section", { has: page.locator("#year") });
  await expect(year.getByRole("heading", { name: "Grlja waterfall through the year" })).toBeVisible();
  await year.getByRole("button", { name: "Autumn", exact: true }).click();
  await expect(year.getByRole("slider")).toHaveAttribute("aria-valuetext", /^Autumn/);
  await expect(year.getByRole("link", { name: "See it in 3D" })).toHaveAttribute("href", /\/en\/explore\/?\?place=grlja&season=autumn$/);
});
