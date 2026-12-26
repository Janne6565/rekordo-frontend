import { type AdminFriendEntry, friendsQuery } from "@/features/admin/adminApi";
import { formatDate } from "@/features/admin/adminFormat";
import {
  CAPTION,
  CountBadge,
  LoadError,
  PersonName,
  PersonPicture,
  ROW_LINK,
  RowSkeleton,
  StateBlock,
} from "@/features/admin/parts";
import { useAdminQuery } from "@/features/admin/useAdminQuery";
import type { UserDetailLogic } from "@/features/admin/useUserDetailLogic";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Inbox, Users } from "lucide-react";
import type { ReactNode } from "react";

export function FriendsTab({ logic }: { readonly logic: UserDetailLogic }) {
  const query = useAdminQuery(friendsQuery(logic.userId));

  if (query.data === undefined) {
    return query.isError ? (
      <LoadError
        title="Freunde konnten nicht geladen werden"
        error={query.error}
        at={query.errorUpdatedAt}
        busy={query.isFetching}
        onRetry={() => void query.refetch()}
      >
        Die Freundesliste kam nicht an. Die anderen Reiter sind davon nicht betroffen.
      </LoadError>
    ) : (
      <RowSkeleton rows={3} round />
    );
  }

  const friends = query.data.friends ?? [];
  const incoming = query.data.incoming ?? [];
  const outgoing = query.data.outgoing ?? [];
  const list = (entries: readonly AdminFriendEntry[], since: string) => (
    <ul>
      {entries.map((entry) => (
        <PersonRow key={entry.person?.id} entry={entry} since={since} from={logic.userId} />
      ))}
    </ul>
  );

  return (
    <div className="md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className="border-line max-md:border-b md:border-r">
        {friends.length === 0 ? (
          <StateBlock icon={Users} title="Keine Freunde">
            Dieses Konto ist mit niemandem befreundet.
          </StateBlock>
        ) : (
          <>
            <Heading count={friends.length}>Freunde</Heading>
            {list(friends, "befreundet seit")}
          </>
        )}
      </section>
      <section className="pb-3">
        <Heading count={incoming.length + outgoing.length}>Offene Anfragen</Heading>
        {incoming.length + outgoing.length === 0 ? (
          <Nothing>Weder gesendet noch erhalten.</Nothing>
        ) : (
          <>
            <h4 className={SUBHEADING}>Gesendet</h4>
            {outgoing.length === 0 ? (
              <Nothing>Keine gesendeten Anfragen.</Nothing>
            ) : (
              list(outgoing, "gesendet am")
            )}
            <h4 className={SUBHEADING}>Erhalten</h4>
            {incoming.length === 0 ? (
              <Nothing>Keine erhaltenen Anfragen.</Nothing>
            ) : (
              list(incoming, "erhalten am")
            )}
          </>
        )}
      </section>
    </div>
  );
}

const SUBHEADING = "px-4 pt-2.5 pb-1 font-semibold text-[12.5px] text-ink/64 md:px-[18px]";

function Heading({ count, children }: { readonly count: number; readonly children: string }) {
  return (
    <h3 className={cn(CAPTION, "flex items-center gap-2 px-4 pt-4 pb-2 md:px-[18px]")}>
      {children}
      <CountBadge>{count}</CountBadge>
    </h3>
  );
}

function Nothing({ children }: { readonly children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 px-4 py-2 text-[12.5px] text-ink/64 md:px-[18px]">
      <Inbox size={15} strokeWidth={1.7} aria-hidden />
      {children}
    </p>
  );
}

function PersonRow({
  entry,
  since,
  from,
}: {
  readonly entry: AdminFriendEntry;
  readonly since: string;
  readonly from: string;
}) {
  const { person } = entry;
  return (
    <li className="relative flex items-center gap-3 border-line border-b px-4 py-2.5 transition-colors last:border-b-0 hover:bg-ink/3 md:px-[18px]">
      <PersonPicture person={person} size={36} />
      <Link
        to="/admin/users/$userId"
        params={{ userId: person?.id ?? "" }}
        search={{ from }}
        className={cn("flex min-w-0 flex-1 flex-col", ROW_LINK)}
      >
        <PersonName person={person} className="font-semibold text-[13.5px] leading-[18px]" />
        <span className="truncate text-[12px] text-ink/64 leading-4">
          {person?.handle != null ? `@${person.handle}` : person?.email}
        </span>
      </Link>
      <span className="flex-none text-right text-[12px] text-ink/64 leading-[17px]">
        {since}
        <br />
        <span className="font-medium text-ink tabular-nums">
          {entry.since != null && formatDate(entry.since)}
        </span>
      </span>
      <ChevronRight size={15} strokeWidth={1.75} aria-hidden className="flex-none text-ink/58" />
    </li>
  );
}
