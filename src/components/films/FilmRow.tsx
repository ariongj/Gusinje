import { FilmCaption } from "./FilmCaption";
import { FilmPlayer } from "./FilmPlayer";
import styles from "./FilmRow.module.css";
import type { FilmView } from "./types";

/** The films of one place or walk, each playing where it stands. */
export function FilmRow({ films }: { films: FilmView[] }) {
  return (
    <ul className={styles.row}>
      {films.map((film) => (
        <li key={film.id} className={styles.film}>
          <FilmPlayer film={film} player={`film-${film.id}`} sizes={films.length > 1 ? "(max-width: 700px) 100vw, 420px" : "(max-width: 960px) 100vw, 820px"} />
          <FilmCaption film={film} withPlaces={false} />
        </li>
      ))}
    </ul>
  );
}
