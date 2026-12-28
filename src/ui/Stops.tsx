/** The places where a touch screen comes to rest, in screens from the top of the section. See `lib/steps.ts`. */
export const Stops = ({ at }: { at: number[] }) => (
  <div className="stops" aria-hidden="true">
    {at.map((screens) => (
      <i key={screens} style={{ top: `calc(${screens} * 100svh)` }} />
    ))}
  </div>
);
