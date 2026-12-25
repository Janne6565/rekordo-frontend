// Real bundle, because the only text this draws is the spoken label.
import { TileRating } from "@/components/TileRating";
import i18n from "@/i18n/config";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("TileRating", () => {
  it("draws nothing at all for a copy with no rating on it", () => {
    // Null is both "unrated" and "the owner keeps their ratings to themselves". Neither
    // may leave a row of hollow stars behind, and neither may be told apart from the other.
    const { container: none } = render(<TileRating rating={null} />);
    expect(none.firstChild).toBeNull();

    const { container: missing } = render(<TileRating rating={undefined} />);
    expect(missing.firstChild).toBeNull();

    // A zero off an older row is a rating nobody gave, not a rating of nothing.
    const { container: zero } = render(<TileRating rating={0} />);
    expect(zero.firstChild).toBeNull();
  });

  it("fills three and hollows two", () => {
    render(<TileRating rating={3} />);

    const bar = screen.getByLabelText("Rate 3 out of 5");
    expect(bar.textContent).toBe("★★★☆☆");
  });

  it("draws a half star between the lit ones and the hollow ones", () => {
    render(<TileRating rating={3.5} />);

    const [lit, half, hollow] = screen.getByLabelText("Rate 3.5 out of 5").children;
    expect(lit?.textContent).toBe("★★★");
    // A hollow star with the left half of a lit one on top.
    expect(half?.textContent).toBe("☆★");
    expect(hollow?.textContent).toBe("☆");
  });

  it("says a half the way the language does", async () => {
    await i18n.changeLanguage("de");
    render(<TileRating rating={4.5} />);
    expect(screen.getByLabelText("4,5 von 5 bewerten")).toBeDefined();
    await i18n.changeLanguage("en");
  });

  it("never draws more than five, whatever the server sends", () => {
    render(<TileRating rating={9} />);

    expect(screen.getByLabelText("Rate 5 out of 5").textContent).toBe("★".repeat(5));
  });
});
