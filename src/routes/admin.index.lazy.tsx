import { UserListPage } from "@/features/admin/UserListPage";
import { createLazyFileRoute } from "@tanstack/react-router";

export const Route = createLazyFileRoute("/admin/")({ component: UserListPage });
