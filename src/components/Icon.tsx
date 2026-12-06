import type { CSSProperties } from "react";

type IconName = "scissors" | "arrow" | "clock" | "calendar" | "check" | "shield" | "sparkles" | "user" | "pin" | "chevron";
const paths: Record<IconName, string[]> = {
  scissors: ["M6 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z", "M6 16a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z", "m8.5 9.5 12-7.5", "m8.5 17.5 12-15.5", "m14 13 6.5 8"],
  arrow: ["M4 12h16", "m14 6 6 6-6 6"],
  clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M12 6v6l4 2"],
  calendar: ["M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z", "M16 2v4M8 2v4M3 10h18", "m9 16 2 2 4-4"],
  check: ["m5 12 4 4L19 6"],
  shield: ["M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6l-9-4Z", "m8 12 3 3 5-6"],
  sparkles: ["m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z", "M20 2v4M18 4h4"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"],
  pin: ["M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z", "M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"],
  chevron: ["m9 5 7 7-7 7"],
};

export function Icon({ name, size = 24, className, style }: { name: IconName; size?: number; className?: string; style?: CSSProperties }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className} style={style}>
    {paths[name].map((path, index) => <path key={index} d={path} />)}
  </svg>;
}
