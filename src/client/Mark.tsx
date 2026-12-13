/** A tick or a cross, so that right and wrong don't rest on colour alone. */
export function Mark({ right }: { right: boolean }) {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
      <path
        pathLength="1"
        d={right ? "M4 12.5l5 5L20 6.5" : "M6 6l12 12M18 6L6 18"}
      />
    </svg>
  );
}
