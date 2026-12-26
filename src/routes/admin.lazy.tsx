import { AdminLayout } from "@/features/admin/AdminLayout";
import { createLazyFileRoute } from "@tanstack/react-router";

// Lazy, like both pages under it: nobody who uses the app should download the operator's panel.
export const Route = createLazyFileRoute("/admin")({
  component: () => <AdminLayout search={Route.useSearch()} />,
});
