import { starGlyphs } from "@/domain/rating";
import { cn } from "@/lib/utils";

/**
 * A rating as type, for the places too small or too many for five icons.
 *
 * The line it sits on sets the size, and the space between the stars as `--star-gap`.
 */
export function StarGlyphs({
  rating,
  hollow,
}: {
  readonly rating: number | null | undefined;
  /** The text colour of a star that was not given. */
  readonly hollow: string;
}) {
  const stars = starGlyphs(rating);
  if (stars === null) return null;

  return (
    <>
      <span className="tracking-(--star-gap) text-accent" aria-hidden>
        {stars.on}
      </span>
      {stars.half && (
        // The gap is a margin here rather than letter spacing, which counts towards the
        // glyph's width: half of that would be a little more than half a star.
        <span className={cn("relative mr-(--star-gap) inline-block", hollow)} aria-hidden>
          ☆<span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden text-accent">★</span>
        </span>
      )}
      <span className={cn("tracking-(--star-gap)", hollow)} aria-hidden>
        {stars.off}
      </span>
    </>
  );
}
