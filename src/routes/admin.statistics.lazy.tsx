import { StatisticsPage } from "@/features/admin/StatisticsPage";
import { createLazyFileRoute } from "@tanstack/react-router";

export const Route = createLazyFileRoute("/admin/statistics")({ component: StatisticsPage });
