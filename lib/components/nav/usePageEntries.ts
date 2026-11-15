import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

export type PageEntry = {
  id: string;
  /** 0 is the page title (from `Header`), 1 a section heading, 2 an entry nested within a section */
  level: 0 | 1 | 2;
  title: string;
};

/** Id of the page title rendered by `Header`, listed first in the contents */
export const PAGE_TITLE_ID = "top";

/**
 * Pages with fewer entries than this don't need a contents list;
 * the page title doesn't count toward it, since a title alone doesn't need one
 */
export const MIN_PAGE_ENTRIES = 2;

/** Whether the contents list is worth showing for these entries */
export function hasEnoughPageEntries(entries: PageEntry[]) {
  return entries.filter(({ level }) => level !== 0).length >= MIN_PAGE_ENTRIES;
}

function getMainContent() {
  return document.querySelector<HTMLElement>("[data-main-scrollable]");
}

function readEntries(): PageEntry[] {
  const main = getMainContent();
  if (!main) {
    return [];
  }

  const entries: PageEntry[] = Array.from(
    main.querySelectorAll<HTMLElement>("[data-toc][id]")
  ).map((element) => ({
    id: element.id,
    level: element.dataset.toc === "2" ? 2 : 1,
    title: (element.dataset.tocTitle ?? element.textContent ?? "").trim()
  }));

  // List the page title first, so the contents cover the whole page (and offer a way back to the top)
  const header = main.querySelector<HTMLElement>(`[id="${PAGE_TITLE_ID}"]`);
  const title = header?.querySelector("[data-title]")?.textContent?.trim();
  if (title) {
    entries.unshift({ id: PAGE_TITLE_ID, level: 0, title });
  }

  return entries;
}

/** Entries for the current page's contents list */
export function usePageEntries() {
  const { pathname } = useLocation();
  const [entries, setEntries] = useState<PageEntry[]>([]);

  useEffect(() => {
    const main = getMainContent();
    if (!main) {
      return;
    }

    let key = "";
    const update = () => {
      const next = readEntries();
      const nextKey = JSON.stringify(next);
      if (nextKey !== key) {
        key = nextKey;
        setEntries(next);
      }
    };

    update();

    // Route content is lazy loaded (and may change without a pathname change)
    const observer = new MutationObserver(update);
    observer.observe(main, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
    };
  }, [pathname]);

  return entries;
}
