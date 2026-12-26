import { PhotoViewer } from "@/features/admin/PhotoViewer";
import { type AdminPhotoDto, photoUrl, photosQuery } from "@/features/admin/adminApi";
import {
  counted,
  formatDate,
  formatSize,
  imageType,
  photoFileName,
} from "@/features/admin/adminFormat";
import { LoadError, StateBlock } from "@/features/admin/parts";
import { useAdminQuery } from "@/features/admin/useAdminQuery";
import type { UserDetailLogic } from "@/features/admin/useUserDetailLogic";
import { Download, FileImage, Image as ImageIcon, ImageOff } from "lucide-react";
import { useState } from "react";

export function UploadsTab({ logic }: { readonly logic: UserDetailLogic }) {
  const { search, show } = logic;
  const query = useAdminQuery(photosQuery(logic.userId));

  if (query.data === undefined) {
    return query.isError ? (
      <LoadError
        title="Fotos konnten nicht geladen werden"
        error={query.error}
        at={query.errorUpdatedAt}
        busy={query.isFetching}
        onRetry={() => void query.refetch()}
      >
        Die Liste der Uploads kam nicht an. Die anderen Reiter sind davon nicht betroffen.
      </LoadError>
    ) : (
      <div aria-busy="true" aria-label="Lädt" className="flex flex-wrap gap-[18px] p-[18px]">
        {["a", "b", "c"].map((key) => (
          <span key={key} className="mc-shimmer h-[200px] w-[200px] rounded-lg" />
        ))}
      </div>
    );
  }

  const photos = query.data;
  if (photos.length === 0) {
    return (
      <StateBlock icon={ImageIcon} title="Keine eigenen Fotos">
        Die meisten Konten laden nichts hoch. Cover kommen aus Apple Music, Discogs und Cover Art
        Archive und zählen nicht zum Speicher.
      </StateBlock>
    );
  }

  const open = photos.find((photo) => photo.id === search.photo);
  const bytes = photos.reduce((sum, photo) => sum + (photo.byteSize ?? 0), 0);
  const quota = logic.user.data?.storage?.quotaBytes ?? 0;

  return (
    <>
      <p className="px-4 pt-4 pb-1.5 text-[12.5px] text-ink/64 md:px-[18px]">
        {counted(photos.length, "Foto", "Fotos")} · {formatSize(bytes)} von {formatSize(quota)} ·
        neueste zuerst
      </p>
      <ul className="grid grid-cols-2 gap-[18px] px-4 pt-2 pb-[22px] sm:grid-cols-[repeat(auto-fill,200px)] md:px-[18px]">
        {photos.map((photo) => (
          <li key={photo.id} className="min-w-0">
            <PhotoTile photo={photo} onOpen={(id) => show({ tab: "uploads", photo: id }, "push")} />
            <p className="mt-2 font-medium text-[12px] tabular-nums leading-[17px]">
              {photo.createdAt != null && formatDate(photo.createdAt)} ·{" "}
              {formatSize(photo.byteSize ?? 0)}
            </p>
            <p className="truncate text-[12px] text-ink/64 leading-[17px]">
              {belongsTo(photo)}: <span className="text-ink">{photoTitle(photo)}</span>
            </p>
          </li>
        ))}
      </ul>
      {open !== undefined && (
        <PhotoViewer
          photo={open}
          photos={photos}
          person={logic.user.data?.summary?.person}
          onSelect={(photo) => show({ tab: "uploads", photo })}
          onClose={() => show({ tab: "uploads" })}
          onJump={() =>
            show(
              open.wishId == null
                ? { album: open.copyId ?? undefined }
                : { tab: "wishlist", wish: open.wishId },
              "push",
            )
          }
        />
      )}
    </>
  );
}

export function belongsTo(photo: AdminPhotoDto): string {
  return photo.wishId == null ? "Album" : "Wunsch";
}

export function photoTitle(photo: AdminPhotoDto): string {
  return photo.title == null || photo.title === "" ? "Ohne Titel" : photo.title;
}

/**
 * One upload. Whether the browser can show it is found out by trying, because the answer
 * for HEIC is yes in Safari and no nearly everywhere else.
 */
export function PhotoTile({
  photo,
  size,
  onOpen,
}: {
  readonly photo: AdminPhotoDto;
  readonly size?: number;
  readonly onOpen: (id: string) => void;
}) {
  const [failed, setFailed] = useState(false);
  const id = photo.id ?? "";
  const frame =
    "relative block aspect-square w-full overflow-hidden rounded-lg bg-[#ebe7e0] shadow-[inset_0_0_0_1px_rgba(25,23,19,.09)]";
  const heic = imageType(photo).startsWith("HEI");
  const Icon = heic ? FileImage : ImageOff;

  if (failed) {
    return (
      <div className={frame} style={{ width: size }}>
        <button
          type="button"
          aria-label={`Foto zu ${photoTitle(photo)} öffnen`}
          onClick={() => onOpen(id)}
          className="absolute inset-0"
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
          <Icon size={22} strokeWidth={1.6} aria-hidden className="text-ink/34" />
          <span className="font-semibold text-[11.5px] text-ink/64 leading-[1.35]">
            {heic ? "HEIC-Foto, keine Vorschau" : "Foto lädt nicht"}
          </span>
          {size === undefined && (
            <a
              href={photoUrl(id)}
              download={photoFileName(photo)}
              className="pointer-events-auto inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border border-ink/16 bg-surface px-2.5 font-semibold text-[11.5px]"
            >
              <Download size={13} strokeWidth={1.8} aria-hidden />
              Herunterladen
            </a>
          )}
        </div>
      </div>
    );
  }
  return (
    <button type="button" onClick={() => onOpen(id)} className={frame} style={{ width: size }}>
      <img
        src={photoUrl(id)}
        alt={`Foto zu ${photoTitle(photo)}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </button>
  );
}
