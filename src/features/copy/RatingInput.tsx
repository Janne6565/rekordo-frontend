import { RatingStar } from "@/components/RatingStar";
import { STARS, ratingAfterPress, starFill } from "@/domain/rating";
import { useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * Five stars to press. What a press does is `ratingAfterPress`, which the phone app shares.
 *
 * Each star is a button that is pressed, half pressed or not, which is what those three
 * presses look like to somebody who cannot see them.
 */
export function RatingInput({
  value,
  onChange,
}: {
  readonly value: number | null;
  readonly onChange: (rating: number | null) => void;
}) {
  const { t } = useTranslation();
  const [pressedLast, setPressedLast] = useState<number | null>(null);

  return (
    <div className="flex h-10 items-center gap-1">
      {STARS.map((star) => {
        const fill = starFill(star, value);
        return (
          <button
            key={star}
            type="button"
            onClick={() => {
              setPressedLast(star);
              onChange(ratingAfterPress(star, value, pressedLast));
            }}
            aria-label={t("editor.rate", { count: star })}
            aria-pressed={fill === "half" ? "mixed" : fill === "full"}
          >
            <RatingStar fill={fill} size={19} hollow="text-ink/20" />
          </button>
        );
      })}
    </div>
  );
}
