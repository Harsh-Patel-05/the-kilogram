import { useEffect, useMemo, useRef, useState } from 'react';
import { Phone, Search, X } from 'lucide-react';
import MenuCategory from './MenuCategory.jsx';
import { useMenu } from '../context/MenuContext.jsx';
import { publicMenuSections } from '../lib/menuBuild.js';
import { filterMenu } from '../lib/menuSearch.js';
import { MENU_JUMP_EVENT } from '../lib/menuNav.js';
import { site } from '../data/site.js';
import './MenuSection.css';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function sectionItemCount(group) {
  return (group?.categories || []).reduce((n, c) => n + (c.items?.length || 0), 0);
}

function slugPanel(title) {
  return String(title || 'more')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Group a long flat list into accordion panels by dish.section or dish family name. */
function splitLongCategory(category) {
  const items = category?.items || [];
  if (items.length <= 10) return [category];

  const bySection = new Map();
  const hasSections = items.some((i) => i.section);
  if (hasSections) {
    for (const item of items) {
      const key = String(item.section || 'More').trim() || 'More';
      if (!bySection.has(key)) bySection.set(key, []);
      bySection.get(key).push(item);
    }
  } else {
    // Family by first word: Manchurian…, Chili…, Hakka…, etc.
    for (const item of items) {
      const first = String(item.name || '')
        .replace(/—.*$/, '')
        .trim()
        .split(/\s+/)[0];
      const key = first || 'More';
      if (!bySection.has(key)) bySection.set(key, []);
      bySection.get(key).push(item);
    }
  }

  if (bySection.size < 2) return [category];

  return [...bySection.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([title, list]) => ({
      ...category,
      id: `${category.id}__${slugPanel(title)}`,
      title: hasSections ? title : `${title} dishes`,
      items: list,
    }));
}

/** Categories → accordion panels for one kitchen section. */
function panelsForGroup(group) {
  const cats = group?.categories || [];
  if (!cats.length) return [];
  if (cats.length > 1) return cats.flatMap((c) => (c.items?.length > 14 ? splitLongCategory(c) : [c]));
  return splitLongCategory(cats[0]);
}

export default function MenuSection() {
  const { menuGroups, loading, error } = useMenu();
  const sections = useMemo(() => publicMenuSections(menuGroups), [menuGroups]);
  const totalCount = useMemo(() => sections.reduce((n, g) => n + sectionItemCount(g), 0), [sections]);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(null);
  const [openCat, setOpenCat] = useState(null);
  const listRef = useRef(null);
  const chipsRef = useRef(null);
  const inputRef = useRef(null);
  const pendingJump = useRef(false);

  useEffect(() => {
    if (!sections.length) return;
    setActive((prev) => {
      const next = prev && sections.some((g) => g.id === prev) ? prev : sections[0].id;
      return next;
    });
  }, [sections]);

  // When the kitchen section changes, open only its first accordion panel
  useEffect(() => {
    if (!active) return;
    const group = sections.find((g) => g.id === active);
    const panels = panelsForGroup(group || { categories: [] });
    setOpenCat(panels[0]?.id || null);
  }, [active, sections]);

  const suggestions = useMemo(() => {
    const names = sections
      .flatMap((g) => g.categories.flatMap((c) => c.items.map((i) => i.name)))
      .filter(Boolean);
    const uniq = [...new Set(names.map((n) => n.split(/\s+/)[0]))].slice(0, 4);
    return uniq.length ? uniq : ['Bhaji', 'Pulao', 'Chinese', 'Punjabi'];
  }, [sections]);

  const { groups: matched, count } = useMemo(() => filterMenu(sections, query), [sections, query]);
  const searching = count !== null;
  const availableIds = useMemo(() => new Set(matched.map((g) => g.id)), [matched]);
  const effectiveActive = searching
    ? null
    : active && availableIds.has(active)
      ? active
      : matched[0]?.id || null;
  const visible = searching ? matched : matched.filter((g) => g.id === effectiveActive);
  const activeCount = effectiveActive
    ? sectionItemCount(sections.find((g) => g.id === effectiveActive))
    : 0;

  const scrollToList = (force = false) => {
    const list = listRef.current;
    if (!list) return;
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
    const offset = headerH + (chipsRef.current?.offsetHeight ?? 0) + 8;
    const top = list.getBoundingClientRect().top;
    if (force || top < offset) {
      window.scrollTo({
        top: window.scrollY + top - offset,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  };

  const centerChip = (id) => {
    const scroller = chipsRef.current?.querySelector('.menu__chips');
    const chip = scroller?.querySelector(`[data-chip="${id}"]`);
    if (!chip) return;
    scroller.scrollTo({
      left: chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const selectChip = (id) => {
    setQuery('');
    setActive(id);
    centerChip(id);
    requestAnimationFrame(() => scrollToList(true));
  };

  const toggleCat = (id) => {
    setOpenCat((prev) => (prev === id ? null : id));
  };

  useEffect(() => {
    const onJump = (e) => {
      pendingJump.current = true;
      setQuery('');
      setActive(e.detail);
    };
    window.addEventListener(MENU_JUMP_EVENT, onJump);
    return () => window.removeEventListener(MENU_JUMP_EVENT, onJump);
  }, []);

  useEffect(() => {
    if (!pendingJump.current) return;
    pendingJump.current = false;
    if (active) centerChip(active);
    requestAnimationFrame(() => scrollToList(true));
  }, [active, query]);

  const onSearchChange = (e) => {
    setQuery(e.target.value);
  };

  const onSearchSubmit = (e) => {
    e.preventDefault();
    inputRef.current?.blur();
    scrollToList(true);
  };

  const clearSearch = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  const statusText = loading
    ? 'Loading live menu…'
    : error
      ? 'Couldn’t load the live menu.'
      : searching
        ? count === 0
          ? `No dishes match “${query.trim()}”`
          : `${count} ${count === 1 ? 'match' : 'matches'} for “${query.trim()}”`
        : effectiveActive
          ? `Tap a subsection to open it · ${activeCount} dishes in this section`
          : totalCount
            ? `${totalCount} dishes · updated live from the kitchen`
            : '';

  return (
    <section id="menu" className="section menu" aria-labelledby="menu-title">
      <div className="container">
        <div className="section-head section-head--center menu__head" data-reveal>
          <p className="eyebrow">Takeaway menu</p>
          <h2 id="menu-title" className="section-title">
            Our Menu
          </h2>
          <p className="section-sub">Pick a section, open a subsection, choose your portion.</p>
        </div>

        <form className="menu__search" role="search" onSubmit={onSearchSubmit}>
          <label htmlFor="menu-search" className="visually-hidden">
            Search dishes
          </label>
          <Search className="menu__search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            id="menu-search"
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck="false"
            placeholder="Search dishes..."
            value={query}
            onChange={onSearchChange}
            disabled={loading || !!error || !totalCount}
          />
          {query && (
            <button type="button" className="menu__search-clear" onClick={clearSearch} aria-label="Clear search">
              <X aria-hidden="true" />
            </button>
          )}
        </form>

        {!loading && !error && totalCount > 0 && !searching && (
          <div className="menu__chipbar" ref={chipsRef}>
            <div className="menu__chips" role="tablist" aria-label="Menu sections">
              {sections
                .filter((g) => availableIds.has(g.id))
                .map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    data-chip={g.id}
                    className={`chip${effectiveActive === g.id ? ' is-active' : ''}`}
                    aria-selected={effectiveActive === g.id}
                    onClick={() => selectChip(g.id)}
                  >
                    {g.label}
                  </button>
                ))}
            </div>
          </div>
        )}

        <p className="menu__status" aria-live="polite">
          {statusText}
        </p>

        <div ref={listRef} className="menu__list" key={searching ? 'search' : effectiveActive || 'empty'}>
          {loading && (
            <div className="menu__empty" role="status">
              <p className="menu__empty-title">Loading menu…</p>
              <p>Pulling the latest dishes from the kitchen.</p>
            </div>
          )}

          {!loading && error && (
            <div className="menu__empty" role="alert">
              <p className="menu__empty-title">Menu is temporarily unavailable.</p>
              <p>Please refresh the page, or call us to place your order.</p>
              <p>
                <a className="btn btn--red" href={site.phoneHref}>
                  <Phone aria-hidden="true" />
                  Call {site.phoneDisplay}
                </a>
              </p>
            </div>
          )}

          {!loading && !error && !totalCount && (
            <div className="menu__empty">
              <p className="menu__empty-title">No dishes published yet.</p>
              <p>Add items in the restaurant Menu page — they’ll show here automatically.</p>
            </div>
          )}

          {!loading &&
            !error &&
            visible.map((group) => {
              const panels = searching ? group.categories || [] : panelsForGroup(group);
              const accordion = !searching && panels.length > 1;
              return (
                <section key={group.id} className="menu-group" aria-labelledby={`mg-${group.id}`}>
                  <h3 id={`mg-${group.id}`} className="menu-group__title">
                    {group.heading}
                  </h3>
                  <div className="menu-group__cats menu-group__cats--accordion">
                    {panels.map((category) => {
                      const isOpen = searching || openCat === category.id || panels.length === 1;
                      return (
                        <MenuCategory
                          key={category.id}
                          category={category}
                          headingId={`mc-${category.id}`}
                          accordion={accordion}
                          open={isOpen}
                          onToggle={() => toggleCat(category.id)}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}

          {!loading && !error && searching && count === 0 && (
            <div className="menu__empty">
              <p className="menu__empty-title">We couldn’t find that one.</p>
              <p>Try another spelling, or pick a section above.</p>
              <div className="menu__empty-chips">
                {suggestions.map((s) => (
                  <button key={s} type="button" className="chip" onClick={() => setQuery(s)}>
                    {s}
                  </button>
                ))}
              </div>
              <p>
                Still not sure? <a href={site.phoneHref}>Call us on {site.phoneDisplay}</a>
              </p>
            </div>
          )}
        </div>

        <aside className="menu__footnote" data-reveal>
          <p>
            <strong>Cooked in groundnut oil only.</strong> We use Amul dairy products.
          </p>
          <a className="btn btn--red" href={site.phoneHref}>
            <Phone aria-hidden="true" />
            Call {site.phoneDisplay}
          </a>
        </aside>
      </div>
    </section>
  );
}
