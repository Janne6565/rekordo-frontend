// The lines are translated strings, so the real bundle is what they are rendered with.
import "@/i18n/config";
import type { ActivityEntryDto } from "@/api/generated/rekordoAPI.schemas";
import { ActivityFeed } from "@/features/friends/ActivityFeed";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...rest }: { readonly children: ReactNode }) => <a {...rest}>{children}</a>,
  useNavigate: () => vi.fn(),
}));

beforeAll(() => {
  // jsdom has no modal dialogs; the open attribute is all the tests need.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

function burst(overrides: Partial<ActivityEntryDto> = {}): ActivityEntryDto {
  const now = Date.now();
  return {
    id: "b-1",
    type: "COPY_ADDED",
    actor: { id: "p-2", handle: "anna", displayName: "Anna" },
    title: "Rumours",
    artistName: "Fleetwood Mac",
    format: "VINYL",
    occurredAt: new Date(now).toISOString(),
    copyCount: 3,
    items: [
      {
        subjectId: "c-1",
        title: "Rumours",
        artistName: "Fleetwood Mac",
        format: "VINYL",
        occurredAt: new Date(now).toISOString(),
      },
      {
        subjectId: "c-2",
        title: "Blue",
        artistName: "Joni Mitchell",
        format: "VINYL",
        occurredAt: new Date(now - 60_000).toISOString(),
      },
      {
        subjectId: "c-3",
        title: "Hounds of Love",
        artistName: "Kate Bush",
        format: "CD",
        occurredAt: new Date(now - 120_000).toISOString(),
      },
    ],
    ...overrides,
  };
}

function acceptedBy(byViewer: boolean): ActivityEntryDto {
  return {
    id: "a-1",
    type: "FRIENDSHIP_ACCEPTED",
    // Whichever way round it went, the person on the line is the other one.
    actor: { id: "p-1", handle: "martaknopf", displayName: "Marta Knopf" },
    occurredAt: new Date().toISOString(),
    copyCount: 1,
    byViewer,
  };
}

describe("ActivityFeed", () => {
  it("tells the person who asked who accepted them", () => {
    render(<ActivityFeed entries={[acceptedBy(false)]} loading={false} />);

    expect(screen.getByText(/accepted your request/)).toBeTruthy();
    expect(screen.getByText("Marta Knopf")).toBeTruthy();
  });

  it("tells the accepter what they did, without handing them their own name", () => {
    render(<ActivityFeed entries={[acceptedBy(true)]} loading={false} />);

    expect(screen.getByText(/^You accepted/)).toBeTruthy();
    expect(screen.getByText("Marta Knopf")).toBeTruthy();
  });

  it("names the first titles of a burst instead of the first record's artist", () => {
    render(<ActivityFeed entries={[burst()]} loading={false} />);

    expect(screen.getByText("Rumours, Blue and 1 more")).toBeTruthy();
  });

  it("counts records hidden since in the line and in the dialog", () => {
    render(<ActivityFeed entries={[burst({ hiddenCount: 2 })]} loading={false} />);

    expect(screen.getAllByText(/added 5 copies/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /added 5 copies/ }));
    expect(screen.getByText("2 records are no longer shared")).toBeTruthy();
  });

  it("lists every record of a burst in the dialog", () => {
    render(<ActivityFeed entries={[burst()]} loading={false} />);

    fireEvent.click(screen.getByRole("button", { name: /added 3 copies/ }));

    expect(screen.getByText("Hounds of Love")).toBeTruthy();
    expect(screen.getByText("Kate Bush")).toBeTruthy();
  });

  it("keeps the old meta line for a burst from a server without items", () => {
    render(<ActivityFeed entries={[burst({ items: undefined })]} loading={false} />);

    expect(screen.getByText(/Fleetwood Mac/)).toBeTruthy();
  });

  it("says how many more a burst holds than its fan of covers shows", () => {
    render(
      <ActivityFeed
        entries={[burst({ copyCount: 7, collapsedCovers: ["a", "b", "c"] })]}
        loading={false}
      />,
    );

    expect(screen.getByText("+4")).toBeTruthy();
  });
});
