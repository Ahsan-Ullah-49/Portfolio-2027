import { icons, type IconName } from "@/data/icons";

/** One drawn icon from data/icons.ts. It takes the colour of the text around it. */
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={icons[name]} />
  </svg>
);
