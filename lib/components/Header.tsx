import { ArrowTopRightOnSquareIcon } from "@heroicons/react/20/solid";
import { useLibraryContext } from "../hooks/useLibraryContext";
import { ExternalLink } from "./ExternalLink";
import { PAGE_TITLE_ID } from "./nav/usePageEntries";

/**
 * Page title, with an optional section label above it.
 * Listed first in the "On this page" contents (with the id "top").
 * Also sets the document title (with React 19), and is read by `compileSearchIndex` to title the page's search results.
 */
export function Header({
  section,
  sourceCodePath,
  title
}: {
  /** Label shown above the title, e.g. the name of the nav section the page belongs to */
  section?: string;
  /** Path of a source file within the repository; adds a link to it (using `repositoryUrl`) */
  sourceCodePath?: string;
  title: string;
}) {
  const { repositoryUrl } = useLibraryContext();

  return (
    <>
      <header
        className="flex flex-col items-start gap-1.5 mb-1"
        id={PAGE_TITLE_ID}
      >
        {section && (
          <span
            className="text-xs font-semibold tracking-wide text-header-section"
            data-section
          >
            {section}
          </span>
        )}
        <h1 className="text-3xl font-semibold tracking-tight leading-tight text-balance">
          <span data-title>{title}</span>
          {sourceCodePath && (
            <ExternalLink
              className="text-sm text-emerald-700 hover:text-ink dark:text-emerald-300 dark:hover:text-ink"
              href={`${repositoryUrl}/blob/main/${sourceCodePath}`}
            >
              <ArrowTopRightOnSquareIcon className="inline-block size-4 fill-current ml-2 mb-1" />
            </ExternalLink>
          )}
        </h1>
      </header>

      <title>{section ? `${section}: ${title}` : title}</title>
    </>
  );
}
