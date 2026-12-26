import { parseUserSearch } from "@/features/admin/adminSearch";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/users/$userId")({ validateSearch: parseUserSearch });
