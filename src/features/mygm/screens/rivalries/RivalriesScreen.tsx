import { useId, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCw,
  Search,
  Swords,
} from "lucide-react";

import RivalryDetailModal from "../../components/dashboard/rivalries/RivalryDetailModal";
import RivalryActionDialog from "../../components/rivalries/RivalryActionDialog";
import RivalryCard from "../../components/rivalries/RivalryCard";
import RivalryEditorDialog from "../../components/rivalries/RivalryEditorDialog";
import { rivalryKindLabels } from "../../components/rivalries/rivalryFormat";
import { useRivalries } from "../../hooks/rivalries/useRivalries";
import type { MyGmOutletContext } from "../../types/mygm.types";
import type {
  RivalriesFilters,
  RivalryListItem,
} from "../../types/rivalries/rivalries.types";

import "./RivalriesScreen.scss";

// 12 fills the grid at 1, 2 and 3 columns; the API allows up to 20
const PAGE_SIZE = 12;

const statusTabs: {
  value: RivalriesFilters["status"];
  label: string;
  word: string;
}[] = [
  { value: "active", label: "Active", word: "active" },
  { value: "resolved", label: "Resolved", word: "resolved" },
  { value: "stale", label: "Inactive", word: "inactive" },
  { value: "all", label: "All", word: "" },
];

const kindPills: { value: RivalriesFilters["kind"]; label: string }[] = [
  { value: "all", label: "All types" },
  ...(["singles", "tag_team", "stable"] as const).map((value) => ({
    value,
    label: rivalryKindLabels[value],
  })),
];

interface Group {
  key: string;
  title: string;
  sub: string;
  items: RivalryListItem[];
  isLead?: boolean;
}

// The API sorts by status, then level (highest first), then last activity, so a page reads top-down
function groupRivalries(
  items: RivalryListItem[],
  status: RivalriesFilters["status"],
): Group[] {
  if (status === "active") {
    return [
      {
        key: "finale",
        title: "Ready for a finale",
        sub: "Level 4 · settle it at your next big show",
        items: items.filter((item) => item.level === 4),
        isLead: true,
      },
      {
        key: "heating",
        title: "Heating up",
        sub: "Levels 2 and 3",
        items: items.filter((item) => item.level === 2 || item.level === 3),
      },
      {
        key: "started",
        title: "Just started",
        sub: "Level 1",
        items: items.filter((item) => item.level === 1),
      },
    ].filter((group) => group.items.length > 0);
  }

  if (status === "all") {
    return [
      {
        key: "active",
        title: "Active",
        sub: "Stories still going",
        items: items.filter((item) => item.status === "active"),
      },
      {
        key: "stale",
        title: "Inactive",
        sub: "No segments for a while",
        items: items.filter((item) => item.status === "stale"),
      },
      {
        key: "resolved",
        title: "Resolved",
        sub: "Finished stories",
        items: items.filter((item) => item.status === "resolved"),
      },
    ].filter((group) => group.items.length > 0);
  }

  return [{ key: status, title: "", sub: "", items }];
}

// Rivalries (c-rivalries.html): status tabs, type pills, and the cards grouped by heat
export default function RivalriesScreen() {
  const { career } = useOutletContext<MyGmOutletContext>();
  const headingId = useId();

  const [selectedFeudId, setSelectedFeudId] = useState<string | null>(null);
  const [editor, setEditor] = useState<{
    rivalry: RivalryListItem | null;
  } | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    rivalry: RivalryListItem;
    action: "resolve" | "delete";
  } | null>(null);
  const [notice, setNotice] = useState("");

  const {
    data,
    filters,
    isLoading,
    isSearching,
    errorMessage,
    updateFilters,
    resetFilters,
    goToPage,
    retry,
  } = useRivalries(career.id, PAGE_SIZE);

  const hasFilterChanges =
    filters.status !== "active" ||
    filters.kind !== "all" ||
    filters.search !== "";
  const tab =
    statusTabs.find((option) => option.value === filters.status) ??
    statusTabs[0];
  const total = data?.total_count ?? 0;
  const summary = tab.word
    ? `${total} ${tab.word}`
    : `${total} ${total === 1 ? "rivalry" : "rivalries"}`;

  function changePage(page: number) {
    goToPage(page);
    document.getElementById(headingId)?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <section className="rivalries-screen" aria-labelledby={headingId}>
      <header className="rivalries-screen__head">
        <h1 id={headingId}>Rivalries</h1>
        <span className="rivalries-screen__sub">
          {data && !isLoading ? summary : " "}
        </span>
        <div className="rivalries-screen__actions">
          <button
            className="rivalries-screen__create"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setEditor({ rivalry: null })}
          >
            <Plus size={18} aria-hidden="true" />
            <span>Create rivalry</span>
          </button>
          <button
            className="rivalries-screen__icon"
            type="button"
            disabled={isLoading}
            aria-label="Refresh rivalries"
            title="Refresh rivalries"
            onClick={retry}
          >
            <RotateCw size={17} aria-hidden="true" />
          </button>
        </div>
      </header>

      {notice && (
        <p className="rivalries-screen__notice" role="status">
          {notice}
        </p>
      )}

      <div
        className="rivalries-screen__tabs"
        role="group"
        aria-label="Rivalry status"
      >
        {statusTabs.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={filters.status === option.value}
            onClick={() => updateFilters({ status: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="rivalries-screen__tools">
        <label className="rivalries-screen__search">
          <span className="rivalries-screen__sr">
            Search rivalries or wrestlers
          </span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search rivalries or wrestlers"
            autoComplete="off"
            maxLength={200}
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
          />
        </label>
        <div
          className="rivalries-screen__types"
          role="group"
          aria-label="Rivalry type"
        >
          {kindPills.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filters.kind === option.value}
              onClick={() => updateFilters({ kind: option.value })}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rivalries-screen__body" aria-busy={isLoading}>
        {isLoading ? (
          <div className="rivalries-screen__grid">
            <span className="rivalries-screen__skeleton" />
            <span className="rivalries-screen__skeleton" />
            <span className="rivalries-screen__skeleton" />
            <p className="rivalries-screen__sr" role="status">
              {isSearching ? "Searching rivalries…" : "Loading rivalries…"}
            </p>
          </div>
        ) : errorMessage ? (
          <div className="rivalries-screen__empty">
            <h2>Rivalries could not be loaded</h2>
            <p role="alert">{errorMessage}</p>
            <button
              className="rivalries-screen__button"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="rivalries-screen__empty">
            <Swords size={30} aria-hidden="true" />
            <h2>
              {hasFilterChanges
                ? "Nothing here"
                : "Every great story needs a rival"}
            </h2>
            <p>
              {hasFilterChanges
                ? "No rivalries match this view. Try another type or search."
                : "Start one here, or mark a match result as a new rivalry when you close a show."}
            </p>
            {hasFilterChanges ? (
              <button
                className="rivalries-screen__button"
                type="button"
                onClick={resetFilters}
              >
                Show active rivalries
              </button>
            ) : (
              <button
                className="rivalries-screen__button is-primary"
                type="button"
                aria-haspopup="dialog"
                onClick={() => setEditor({ rivalry: null })}
              >
                <Plus size={17} aria-hidden="true" /> Create rivalry
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="rivalries-screen__sr" role="status">
              Showing {data.items.length} of {data.total_count}
            </p>
            {groupRivalries(data.items, filters.status).map((group) => (
              <section
                key={group.key}
                className="rivalries-screen__group"
                aria-label={group.title || undefined}
              >
                {group.title && (
                  <header className="rivalries-screen__group-head">
                    <h2>{group.title}</h2>
                    <span>{group.sub}</span>
                  </header>
                )}
                <ul
                  className={`rivalries-screen__grid${group.isLead ? " is-lead" : ""}`}
                >
                  {group.items.map((rivalry) => (
                    <li key={rivalry.id}>
                      <RivalryCard
                        rivalry={rivalry}
                        currentTick={data.current_tick}
                        isLead={group.isLead}
                        onOpen={() => setSelectedFeudId(rivalry.id)}
                        onEdit={() => setEditor({ rivalry })}
                        onFinish={() =>
                          setPendingAction({ rivalry, action: "resolve" })
                        }
                        onDelete={() =>
                          setPendingAction({ rivalry, action: "delete" })
                        }
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {data.total_pages > 1 && (
              <nav
                className="rivalries-screen__pages"
                aria-label="Rivalries pagination"
              >
                <button
                  type="button"
                  disabled={data.page <= 1}
                  aria-label="Previous page"
                  onClick={() => changePage(data.page - 1)}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <span>
                  Page <b>{data.page}</b> of {data.total_pages}
                </span>
                <button
                  type="button"
                  disabled={data.page >= data.total_pages}
                  aria-label="Next page"
                  onClick={() => changePage(data.page + 1)}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>

      <RivalryDetailModal
        careerId={career.id}
        feudId={selectedFeudId}
        onClose={() => setSelectedFeudId(null)}
      />

      {editor && (
        <RivalryEditorDialog
          careerId={career.id}
          currentTick={data?.current_tick ?? career.current_tick}
          rivalry={editor.rivalry}
          onClose={() => setEditor(null)}
          onSaved={() => {
            const created = !editor.rivalry;
            setEditor(null);
            setNotice(
              created
                ? "Rivalry created. Its story starts now."
                : "Rivalry updated.",
            );
            if (created) resetFilters();
            retry();
          }}
        />
      )}

      {pendingAction && (
        <RivalryActionDialog
          key={`${pendingAction.rivalry.id}:${pendingAction.action}`}
          careerId={career.id}
          currentTick={data?.current_tick ?? career.current_tick}
          rivalry={pendingAction.rivalry}
          action={pendingAction.action}
          onClose={() => setPendingAction(null)}
          onCompleted={() => {
            setNotice(
              pendingAction.action === "delete"
                ? "Rivalry deleted. Its matches and shows were kept."
                : "Rivalry finished. You can find it under Resolved.",
            );
            setSelectedFeudId(null);
            setPendingAction(null);
            retry();
          }}
        />
      )}
    </section>
  );
}
