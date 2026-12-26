import { parseLoginSearch } from "@/features/admin/adminSearch";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({ validateSearch: parseLoginSearch });
