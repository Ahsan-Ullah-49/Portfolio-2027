import type { Art, Paint } from "@/data/order";

const cream = "#fbf3e6",
  ink = "#0d1019",
  orange = "#ff6b2c",
  sun = "#ffc24a";
/** The picture on a stamp, drawn on a field of 100 by 84. */
const art: Record<Art, React.ReactNode> = {
  cube: (
    <>
      <path d="M50 8 82 25 50 42 18 25Z" fill={cream} />
      <path d="M18 25 50 42V78L18 61Z" fill={orange} />
      <path d="M82 25 50 42V78L82 61Z" fill={sun} />
      <path d="M50 17 65 25 50 33 35 25Z" fill={ink} />
    </>
  ),
  shop: (
    <>
      <path d="M18 34H82V76H18Z" fill={cream} />
      <path d="M26 48H50V67H26Z" fill="#5fb0ff" />
      <path d="M58 48H74V76H58Z" fill={ink} />
      <path
        d="M14 12H86L94 34A8.800 8.800 0 0 1 76.400 34 8.800 8.800 0 0 1 58.800 34 8.800 8.800 0 0 1 41.200 34 8.800 8.800 0 0 1 23.600 34 8.800 8.800 0 0 1 6 34Z"
        fill={ink}
      />
      <path
        d="M32 12H44L41.200 34A8.800 8.800 0 0 1 23.600 34ZM56 12H68L76.400 34A8.800 8.800 0 0 1 58.800 34Z"
        fill={cream}
      />
      <circle cx="70" cy="63" r="1.800" fill={sun} />
    </>
  ),
  bars: (
    <>
      <rect x="10" y="8" width="80" height="68" rx="6" fill={cream} />
      <path d="M10 14a6 6 0 0 1 6-6H84a6 6 0 0 1 6 6V21H10Z" fill={ink} />
      <path d="M20 47H31V67H20ZM36 37H47V67H36ZM52 51H63V67H52Z" fill="#1c7449" />
      <path d="M68 28H79V67H68Z" fill={orange} />
    </>
  ),
  flow: (
    <>
      <path d="M22 22H50V67H78M50 40H78" fill="none" stroke={cream} strokeWidth="5" />
      <rect x="8" y="10" width="28" height="24" rx="6" fill={sun} />
      <circle cx="50" cy="42" r="13" fill={cream} />
      <path
        d="M50 33 52.500 39.500 59 42 52.500 44.500 50 51 47.500 44.500 41 42 47.500 39.500Z"
        fill="#b8283b"
      />
      <rect x="68" y="28" width="24" height="22" rx="6" fill="#5fd38c" />
      <rect x="68" y="56" width="24" height="21" rx="6" fill={orange} />
    </>
  ),
  robot: (
    <>
      <path d="M50 8V20" stroke={orange} strokeWidth="5" />
      <circle cx="50" cy="8" r="6" fill={orange} />
      <rect x="7" y="36" width="14" height="22" rx="6" fill={orange} />
      <rect x="79" y="36" width="14" height="22" rx="6" fill={orange} />
      <rect x="15" y="18" width="70" height="57" rx="18" fill={cream} />
      <rect x="23" y="27" width="54" height="38" rx="12" fill={ink} />
      <path d="M38 40V46M62 40V46" stroke={cream} strokeWidth="6.500" strokeLinecap="round" />
      <path d="M43 54Q50 60 57 54" fill="none" stroke={cream} strokeWidth="3.500" strokeLinecap="round" />
    </>
  ),
  pen: (
    <>
      <path
        d="M6 66C24 34 40 88 58 70S82 52 94 66"
        fill="none"
        stroke={cream}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <g transform="translate(26 66) rotate(-45)">
        <path d="M0 0 20 -15H42V15H20Z" fill={ink} />
        <path d="M0 0H20" stroke={cream} strokeWidth="2.500" />
        <circle cx="23" cy="0" r="4.500" fill={cream} />
        <path d="M45 -16H78V16H45Z" fill={cream} />
        <path d="M62 -16H78V16H62Z" fill="#e0432a" />
      </g>
    </>
  ),
  film: (
    <>
      <path d="M12 34H88V70a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6Z" fill={cream} />
      <path d="M11 20 84 4 87 17 14 33Z" fill={ink} />
      <path d="M26 17 38 14 42 27 29 30ZM50 11.500 62 9 66 21.500 54 24Z" fill={cream} />
      <path d="M42 42 64 55 42 68Z" fill={orange} />
    </>
  ),
  horn: (
    <>
      <path d="M22 50H37L42 76H29Z" fill={ink} />
      <path d="M17 32H40L72 12V74L40 54H17a5 5 0 0 1-5-5V37a5 5 0 0 1 5-5Z" fill={cream} />
      <path d="M72 12C81 26 81 60 72 74Z" fill={ink} />
      <path d="M85 28 94 21M87 43H98M85 58 94 65" stroke={cream} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
};
/** The edge of a stamp: half circles cut out of all four sides. */
const edge = (() => {
  const r = 3.6;
  let d = "M0 0";
  const side = (count: number, step: number, x: number, y: number) => {
    const flat = step / 2 - r;
    for (let i = 0; i < count; i++)
      d += `l${x * flat} ${y * flat}a${r} ${r} 0 0 0 ${x * 2 * r} ${y * 2 * r}l${x * flat} ${y * flat}`;
  };
  side(10, 12, 1, 0);
  side(12, 12, 0, 1);
  side(10, 12, -1, 0);
  side(12, 12, 0, -1);
  return `${d}Z`;
})();

/** One postage stamp: a kind of work, its picture and its name. */
export const Stamp = ({ name, picture, paint }: { name: string; picture: Art; paint: Paint }) => (
  <svg className="stamp" viewBox="0 0 120 144" aria-hidden="true">
    <path d={edge} fill={cream} />
    <rect x="9" y="9" width="102" height="126" rx="3" fill={paint.main} />
    <svg x="21" y="18" width="78" height="68" viewBox="0 0 100 84" overflow="visible">
      {art[picture]}
    </svg>
    {name.split(" ").map((w, i) => (
      <text
        key={i}
        x="60"
        y={108 + i * 16}
        textAnchor="middle"
        fill={paint.on}
        fontSize="16"
        fontWeight="850"
        letterSpacing="-0.5"
      >
        {w}
      </text>
    ))}
  </svg>
);

/** The ink of the post office over a stamp. */
export const Postmark = () => (
  <svg className="postmark" viewBox="0 0 220 110" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="3">
      <circle cx="55" cy="55" r="50" />
      <circle cx="55" cy="55" r="32" />
      <path d="M108 32q14-9 28 0t28 0 28 0 24 0M112 48q12-9 26 0t28 0 28 0 24 0M112 64q12-9 26 0t28 0 28 0 24 0M108 80q14-9 28 0t28 0 28 0 24 0" />
    </g>
    <path id="mark-way" d="M55 95.500A40.500 40.500 0 1 1 55.100 95.500" fill="none" />
    <g fill="currentColor" fontWeight="800">
      <text fontSize="11.500" letterSpacing="1.700">
        <textPath href="#mark-way" startOffset="50%" textAnchor="middle">
          OKARA, PAKISTAN
        </textPath>
      </text>
      <text x="55" y="61" fontSize="17" textAnchor="middle">
        2026
      </text>
    </g>
  </svg>
);
