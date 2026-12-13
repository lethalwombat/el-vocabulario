import { useCountUp } from "./useCountUp.ts";

/** A number that counts from its last value when it changes. */
export function Figure({ value, unit = "" }: { value: number; unit?: string }) {
  return `${useCountUp(value).toLocaleString("en")}${unit}`;
}
