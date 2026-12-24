/** The photo that stands for a walk, a tour or an itinerary: on its card, its page and its share preview. */

import { getPlace } from "@/content";

import { commonsPhotos } from "./photos";
import type { Itinerary, ItineraryLength, Photo, Route, TourTheme, VirtualTour } from "./types";

/** A photo of a place on the route, or of where it starts (the canyon shows the waterfall, never a guessed trail). */
export function routePhoto(route: Route): Photo | undefined {
  const along = [...route.places, ...(route.start?.place ? [route.start.place] : [])];
  return route.photo ?? along.map((slug) => getPlace(slug).photos[0]).find(Boolean);
}

/** A photo of its own for each tour, so cards side by side never repeat one. */
const TOUR_PHOTO: Record<TourTheme, Photo> = {
  highlights: commonsPhotos.gusinjeValley,
  "villages-culture": commonsPhotos.gusinjeHouses,
  water: commonsPhotos.grlja,
  mountains: commonsPhotos.karanfilWest,
};

export const tourPhoto = (tour: VirtualTour): Photo => TOUR_PHOTO[tour.theme];

/** Each itinerary shows somewhere it goes. */
const ITINERARY_PHOTO: Record<ItineraryLength, Photo> = {
  short: commonsPhotos.aliPashaSprings,
  "one-day": commonsPhotos.gusinjeHaystacks,
  weekend: commonsPhotos.grbajaEvening,
  long: commonsPhotos.zlaKolataNorthFace,
};

export const itineraryPhoto = (itinerary: Itinerary): Photo => ITINERARY_PHOTO[itinerary.length];

/** Travel tips: a photo of what each is about, none of them on another card of the same page. */
const TIP_PHOTO: Record<string, Photo> = {
  "getting-here": commonsPhotos.gusinjeAerial,
  "where-to-stay": commonsPhotos.vusanjeGuesthouses,
  "seasons-and-packing": commonsPhotos.karanfilWinter,
  "food-culture-respect": commonsPhotos.gusinjeHouses,
  "families-and-accessibility": commonsPhotos.blueEye,
  "guides-and-outdoor-preparation": commonsPhotos.ropojanaHiker,
  "money-connectivity-services": commonsPhotos.gusinjeValley,
  "responsible-travel": commonsPhotos.hridskoLake,
  "safety-and-emergencies": commonsPhotos.karanfili,
};

export const tipPhoto = (slug: string): Photo | undefined => TIP_PHOTO[slug];
