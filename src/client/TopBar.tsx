import type { ReactNode } from "react";
import { goHome } from "./nav.ts";

/** The row at the top of every screen. */
export function TopBar({ children }: { children: ReactNode }) {
  return <header className="topbar">{children}</header>;
}

/** Leaves the screen: a chevron goes back, a cross ends or closes. */
export function Leave({
  icon,
  label,
}: {
  icon: "back" | "close";
  label: string;
}) {
  return (
    <button type="button" className="leave" aria-label={label} onClick={goHome}>
      <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
        <path d={icon === "back" ? "M15 5l-7 7 7 7" : "M6 6l12 12M18 6L6 18"} />
      </svg>
    </button>
  );
}

/** A page reached from the start page. */
export function PageBar({ title }: { title: string }) {
  return (
    <TopBar>
      <Leave icon="back" label="Back" />
      <h1 className="title">{title}</h1>
    </TopBar>
  );
}
