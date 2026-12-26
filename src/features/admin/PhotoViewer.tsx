import { belongsTo, photoTitle } from "@/features/admin/UploadsTab";
import { type AdminPersonDto, type AdminPhotoDto, photoUrl } from "@/features/admin/adminApi";
import { formatDateTime, formatSize, imageType, photoFileName } from "@/features/admin/adminFormat";
import { personName } from "@/features/admin/parts";
import { useOverlayDialog } from "@/features/admin/useOverlayDialog";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Download, FileImage, ImageOff, X } from "lucide-react";
import { type ReactNode, useState } from "react";

/** An upload at full size (5a), or the reason this browser cannot draw it (5b). */
export function PhotoViewer({
  photo,
  photos,
  person,
  onSelect,
  onClose,
  onJump,
}: {
  readonly photo: AdminPhotoDto;
  readonly photos: readonly AdminPhotoDto[];
  readonly person: AdminPersonDto | null | undefined;
  readonly onSelect: (id: string) => void;
  readonly onClose: () => void;
  readonly onJump: () => void;
}) {
  const index = photos.indexOf(photo);
  const step = (by: number) => {
    const next = photos[index + by]?.id;
    if (next != null) onSelect(next);
  };
  const dialog = useOverlayDialog({
    onClose,
    keys: { ArrowLeft: () => step(-1), ArrowRight: () => step(1) },
  });
  const [loaded, setLoaded] = useState<{ id: string; size: string | null } | null>(null);
  const id = photo.id ?? "";
  const known = loaded?.id === id ? loaded : null;
  const failed = known !== null && known.size === null;
  const type = imageType(photo);
  const download = { href: photoUrl(id), download: photoFileName(photo) };

  return (
    <dialog
      {...dialog}
      aria-label={`Foto zu ${photoTitle(photo)}`}
      className="fixed inset-x-0 top-14 bottom-0 m-0 h-auto max-h-none w-full max-w-none bg-[#0f0e0c]/94 text-[#f4f1ec] outline-none backdrop:bg-transparent open:flex open:max-md:flex-col"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-none items-center justify-between px-[18px] py-2 font-medium text-[#f4f1ec]/75 text-[13px]">
          {index + 1} von {photos.length}
          <button
            type="button"
            aria-label="Schließen"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#f4f1ec] hover:bg-[#f4f1ec]/10"
          >
            <X size={20} strokeWidth={1.8} aria-hidden />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-between gap-2 px-2 pb-4 md:gap-4 md:px-6 md:pb-[30px]">
          <Arrow label="Vorheriges Foto" disabled={index <= 0} onClick={() => step(-1)}>
            <ChevronLeft size={20} strokeWidth={1.8} aria-hidden />
          </Arrow>
          {failed ? (
            <Unshowable type={type}>
              <a
                {...download}
                className="mt-1.5 inline-flex h-10 items-center gap-2 rounded-full bg-[#f4f1ec] px-4 font-semibold text-[13.5px] text-ink"
              >
                <Download size={15} strokeWidth={1.8} aria-hidden />
                Herunterladen · {formatSize(photo.byteSize ?? 0)}
              </a>
            </Unshowable>
          ) : (
            <img
              key={id}
              src={photoUrl(id)}
              alt={`Foto zu ${photoTitle(photo)}`}
              onLoad={({ currentTarget: image }) =>
                setLoaded({ id, size: `${image.naturalWidth} × ${image.naturalHeight}` })
              }
              onError={() => setLoaded({ id, size: null })}
              className="max-h-full min-h-0 min-w-0 max-w-full rounded-md object-contain"
            />
          )}
          <Arrow
            label="Nächstes Foto"
            disabled={index >= photos.length - 1}
            onClick={() => step(1)}
          >
            <ChevronRight size={20} strokeWidth={1.8} aria-hidden />
          </Arrow>
        </div>
      </div>

      <aside className="flex flex-none flex-col gap-3.5 bg-[#1e1c19] p-4 pb-[calc(1rem+var(--spacing-safe))] max-md:max-h-[45%] max-md:overflow-y-auto md:w-[300px] md:overflow-y-auto md:p-[22px]">
        <dl className="grid grid-cols-2 gap-3.5 md:grid-cols-1">
          <Fact label="Hochgeladen">
            {photo.createdAt != null && formatDateTime(photo.createdAt)}
          </Fact>
          <Fact label="Größe">
            {[formatSize(photo.byteSize ?? 0), known?.size, type]
              .filter((part) => part != null)
              .join(" · ")}
          </Fact>
          <Fact label="Gehört zu">
            {belongsTo(photo)}{" "}
            <button
              type="button"
              onClick={onJump}
              className="break-words text-left text-[#d08a5f] underline underline-offset-2"
            >
              {photoTitle(photo)}
            </button>
          </Fact>
          <Fact label="Konto">
            {personName(person)}
            {person?.displayName != null && person.handle != null && ` · @${person.handle}`}
          </Fact>
          <Fact label="Foto-ID" className="max-md:col-span-2">
            <span className="break-all font-mono text-[12px]">{id}</span>
          </Fact>
        </dl>
        <a
          {...download}
          className="mt-auto flex h-10 flex-none items-center justify-center gap-2 rounded-full border border-[#f4f1ec]/22 font-semibold text-[13px] hover:bg-[#f4f1ec]/10"
        >
          <Download size={15} strokeWidth={1.8} aria-hidden />
          Original herunterladen
        </a>
      </aside>
    </dialog>
  );
}

function Unshowable({ type, children }: { readonly type: string; readonly children: ReactNode }) {
  const heic = type.startsWith("HEI");
  const Icon = heic ? FileImage : ImageOff;
  return (
    <div className="flex aspect-square max-h-full min-w-0 max-w-[520px] flex-1 flex-col items-center justify-center gap-3 rounded-[10px] bg-[#24211d] p-5 text-center md:p-10">
      <Icon size={40} strokeWidth={1.4} aria-hidden className="flex-none text-[#f4f1ec]/50" />
      <h2 className="font-serif text-[20px] leading-tight md:text-[22px]">
        {heic ? "Dieser Browser kann HEIC nicht anzeigen" : "Das Foto ließ sich nicht anzeigen"}
      </h2>
      <p className="max-w-[340px] text-[#f4f1ec]/70 text-[13px] leading-[19px]">
        {heic
          ? "Safari zeigt HEIC-Fotos direkt an. Hier kannst du die Datei herunterladen und lokal öffnen."
          : "Die Datei fehlt im Speicher, ist beschädigt oder kam nicht an."}
      </p>
      {children}
    </div>
  );
}

function Arrow({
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
      className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#f4f1ec]/10 enabled:hover:bg-[#f4f1ec]/20 disabled:cursor-default disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Fact({
  label,
  className,
  children,
}: {
  readonly label: string;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="font-mono font-semibold text-[#f4f1ec]/60 text-[10.5px] uppercase tracking-[.08em]">
        {label}
      </dt>
      <dd className="mt-1 break-words font-medium text-[13px] leading-[19px]">{children}</dd>
    </div>
  );
}
