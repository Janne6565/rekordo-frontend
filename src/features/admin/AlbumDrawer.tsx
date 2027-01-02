import { AlbumMarks } from "@/features/admin/AlbumsTab";
import { PhotoTile } from "@/features/admin/UploadsTab";
import { type AdminCopyDto, photosQuery } from "@/features/admin/adminApi";
import { factsOf, isPending, titleOf } from "@/features/admin/albumRows";
import { AdminCover, CAPTION, Stars } from "@/features/admin/parts";
import { useAdminQuery } from "@/features/admin/useAdminQuery";
import { useOverlayDialog } from "@/features/admin/useOverlayDialog";
import { useWide } from "@/features/admin/useWide";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import type { ReactNode } from "react";

/** One copy (4a to 4c), from the side on a desk and from below on a phone. */
export function AlbumDrawer({
  userId,
  joinedAt,
  copy,
  copies,
  onSelect,
  onClose,
  onPhoto,
}: {
  readonly userId: string;
  readonly joinedAt: string | null | undefined;
  readonly copy: AdminCopyDto;
  /** The list the arrows walk through. */
  readonly copies: readonly AdminCopyDto[];
  readonly onSelect: (id: string) => void;
  readonly onClose: () => void;
  readonly onPhoto: (id: string) => void;
}) {
  const wide = useWide();
  const index = copies.indexOf(copy);
  const step = (by: number) => {
    const next = copies[index + by]?.id;
    if (next != null) onSelect(next);
  };
  const dialog = useOverlayDialog({
    onClose,
    keys: { ArrowUp: () => step(-1), ArrowDown: () => step(1) },
  });
  const photos = useAdminQuery(photosQuery(userId));
  const own = (photos.data ?? []).filter((photo) => photo.copyId === copy.id);
  const facts = factsOf(copy, joinedAt);
  const pending = isPending(copy);

  return (
    <dialog
      {...dialog}
      aria-label={`Album ${titleOf(copy)}`}
      className="fixed inset-x-0 top-14 bottom-0 m-0 h-auto max-h-none w-full max-w-none bg-ink/18 text-ink backdrop:bg-transparent"
    >
      <div className="absolute flex flex-col bg-surface max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[92%] max-md:rounded-t-2xl md:inset-y-0 md:right-0 md:w-[460px] md:shadow-[-1px_0_0_rgba(25,23,19,.09),-16px_0_40px_rgba(25,23,19,.1)]">
        <div className="flex flex-none items-center gap-2 border-line border-b py-3 pr-3.5 pl-5">
          <span className="flex-1 font-semibold text-[12px] text-ink/64">
            Album {index + 1} von {copies.length}
          </span>
          <IconButton label="Vorheriges Album" disabled={index <= 0} onClick={() => step(-1)}>
            <ChevronUp size={15} strokeWidth={1.8} aria-hidden />
          </IconButton>
          <IconButton
            label="Nächstes Album"
            disabled={index >= copies.length - 1}
            onClick={() => step(1)}
          >
            <ChevronDown size={15} strokeWidth={1.8} aria-hidden />
          </IconButton>
          <button
            type="button"
            aria-label="Schließen"
            onClick={onClose}
            className="ml-1 flex h-[30px] w-[30px] items-center justify-center rounded-lg hover:bg-ink/5"
          >
            <X size={16} strokeWidth={1.8} aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-[22px] pb-[calc(1.5rem+var(--spacing-safe))] md:px-6">
          <div className="flex items-end gap-[18px]">
            <AdminCover
              url={copy.coverArtUrl}
              format={copy.format}
              pendingBarcode={copy.pendingBarcode}
              size={wide && copy.coverArtUrl != null ? 160 : 112}
            />
            <div className="min-w-0 flex-1">
              <span className="mb-1.5 flex flex-wrap gap-1 empty:hidden">
                <AlbumMarks copy={copy} />
              </span>
              <h2
                className={cn(
                  "break-words",
                  pending
                    ? "font-mono text-[20px] leading-tight"
                    : "font-serif text-[24px] leading-[1.1] md:text-[28px]",
                )}
              >
                {titleOf(copy)}
              </h2>
              <p className="mt-1 font-medium text-[13.5px] text-ink/64 leading-5">
                {pending
                  ? "Noch nicht aufgelöst. Titel, Künstler und Cover kommen, sobald der Barcode gefunden wird."
                  : copy.artistName}
              </p>
            </div>
          </div>

          <dl className="mt-5">
            {facts.rows.map(([label, value]) => (
              <div
                key={label}
                className="grid grid-cols-[104px_minmax(0,1fr)] gap-3 border-line border-t py-2.5 md:grid-cols-[120px_minmax(0,1fr)]"
              >
                <dt className="font-medium text-[12.5px] text-ink/64 leading-[18px]">{label}</dt>
                <dd
                  className={cn(
                    "whitespace-pre-line break-words font-medium text-[13px] leading-[18px]",
                    label === "Katalog-ID" && "break-all font-mono text-[12px]",
                  )}
                >
                  {label === "Bewertung" ? <Rating value={copy.rating ?? 0} /> : value}
                </dd>
              </div>
            ))}
          </dl>

          {copy.notes != null && copy.notes !== "" && (
            <section className="mt-3 rounded-[10px] border border-line bg-paper px-3.5 py-3">
              <h3 className={CAPTION}>Notiz</h3>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-[13px] leading-5">
                {copy.notes}
              </p>
            </section>
          )}

          {own.length > 0 && (
            <section className="mt-5">
              <h3 className={CAPTION}>{own.length === 1 ? "Eigenes Foto" : "Eigene Fotos"}</h3>
              <div className="mt-2 flex flex-wrap gap-3">
                {own.map((photo) => (
                  <PhotoTile key={photo.id} photo={photo} size={112} onOpen={onPhoto} />
                ))}
              </div>
            </section>
          )}
          {photos.isError && photos.data === undefined && copy.previewPhotoId != null && (
            <p className="mt-4 text-[12px] text-ink/64">
              Zu diesem Album gibt es ein eigenes Foto, es ließ sich aber nicht laden.
            </p>
          )}

          {facts.missing.length > 0 && (
            <p className="mt-4 text-[12px] text-ink/64">
              Nicht angegeben: {facts.missing.join(", ")}.
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}

function Rating({ value }: { readonly value: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Stars rating={value} size={14} />
      {value.toLocaleString("de-DE")}
    </span>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  readonly label: string;
  readonly disabled: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-line text-ink/64 enabled:hover:bg-ink/5 disabled:cursor-default disabled:opacity-40"
    >
      {children}
    </button>
  );
}
