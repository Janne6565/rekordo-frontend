import { applyPageMeta } from "@/seo/applyPageMeta";
import { pageMetaFor } from "@/seo/pageMeta";
import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

/** Keeps the title, description, robots and canonical tags in step with the route. */
export function PageMetaSync() {
  const { t, i18n } = useTranslation();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const language = i18n.language;

  useEffect(() => {
    applyPageMeta(pageMetaFor(pathname, t), language);
  }, [pathname, language, t]);

  return null;
}
