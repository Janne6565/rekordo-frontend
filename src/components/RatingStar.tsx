import type { StarFill } from "@/domain/rating";
import { Star, StarHalf } from "lucide-react";

/**
 * One star of a rating as an icon: lit, half lit or hollow.
 *
 * The half is the icon set's own left half laid over the hollow star, so the side that was
 * not given keeps its outline and the row keeps its width.
 */
export function RatingStar({
  fill,
  size,
  hollow,
}: {
  readonly fill: StarFill;
  readonly size: number;
  /** The text colour of a star that was not given. */
  readonly hollow: string;
}) {
  const full = fill === "full";
  return (
    <span className="relative block" aria-hidden>
      <Star
        size={size}
        strokeWidth={1.5}
        className={full ? "text-accent" : hollow}
        fill={full ? "currentColor" : "none"}
      />
      {fill === "half" && (
        <StarHalf
          size={size}
          strokeWidth={1.5}
          className="absolute inset-0 text-accent"
          fill="currentColor"
        />
      )}
    </span>
  );
}
