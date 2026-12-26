import { UserDetailPage } from "@/features/admin/UserDetailPage";
import { createLazyFileRoute } from "@tanstack/react-router";

export const Route = createLazyFileRoute("/admin/users/$userId")({
  component: () => {
    const { userId } = Route.useParams();
    // Keyed, so that nothing typed or unfolded for one person carries over to the next.
    return <UserDetailPage key={userId} userId={userId} />;
  },
});
