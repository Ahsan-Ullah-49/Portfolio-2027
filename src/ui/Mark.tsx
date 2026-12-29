/** His sign: a written A, and the bar of the letter is a leaf. `letter` and `leaf` are drawn on a field of 100 by 100. */
export const letter =
  "M49 13C56 14 61 18 63.500 25L78 70C80 76.500 83.500 80 90 80.500 84.500 88.500 71 89 66.500 76L46.500 21C45.500 17.500 46.500 14.500 49 13Z M47.500 27C44.500 47 37.500 65 27 77 20.500 84.500 11.500 86.500 9 80.500 7 75 12 70.500 16.500 73.500 15.500 78 20 77.500 23.500 73 33 61 40 44 43 25Z";
export const leaf = "M30.500 62C40 50.500 55 58.500 66 48.500 66.500 62.500 48 71 30.500 62Z";

/** The sign on its round navy ground. */
export const Mark = () => (
  <svg className="mark" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="50" fill="#1c2750" />
    <g transform="translate(15.4 11.6) scale(.72)">
      <path d={letter} fill="#f1ebe2" />
      <path d={leaf} fill="#ff6b2c" />
    </g>
  </svg>
);
