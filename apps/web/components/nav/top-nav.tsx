'use client';

import { Icon } from '@/components/ui/icon';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { UserProfile } from '@/features/account/api/contracts';
import { useAthleteGroupsQuery, useAthletesQuery } from '@/features/athletes';
import type { AuthCurrentUser } from '@/features/auth/api/contracts';
import {
  DEFAULT_SEASON_ID,
  DeleteSeasonModal,
  NewSeasonModal,
  SEASON_SLUG_TOKEN,
  buildSeasonSlug,
  extractSeasonSubpath,
  useCreateSeasonMutation,
  useDeleteSeasonMutation,
  useHydrateSeasons,
  useSeasonListQuery,
  useSeasonStore,
  useSeasonVisibilityQuery,
  useSetSeasonVisibilityMutation,
  useSubjectActiveSeason,
  useSubjectSeasons,
  useUpdateSeasonMutation,
  withSeasonSlug,
} from '@/features/planning/seasons';
import { type Subject, subjectHref } from '@/lib/coaching/subject';
import { useSubject } from '@/lib/coaching/use-subject';
import { useViewerRole } from '@/lib/coaching/use-viewer-role';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { Link } from '@/lib/i18n/link';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { useActiveRoleStore } from '@/lib/nav/active-role';
import { useNavLayoutStore } from '@/lib/nav/layout-store';
import {
  NAV_ROLE_LABEL,
  type NavRole,
  type TopNavSection,
  isRouteActive,
  navRoleFromUserRole,
  resolveActiveSection,
  resolveActiveSubItemId,
  topNavForRole,
} from '@/lib/nav/top-nav-config';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { BrandLockup } from '@/shared/ui';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { RenameSeasonModal } from './rename-season-modal';

// CMP-R007-NAV-TopNav — barra de navegación superior + sub-nav contextual.
// Rediseño Figma R007 (node 11407:811). Sustituye al Sidebar izquierdo:
//   · Fila 1: logo · secciones primarias (role-aware) · acciones (búsqueda,
//     notificaciones, tema, selector de rol, avatar).
//   · Fila 2: sub-navegación horizontal de la sección activa (si la tiene).

interface TopNavProps {
  authUser: AuthCurrentUser | null;
  profile: UserProfile | null;
  onOpenSearch: () => void;
  onOpenNotif: () => void;
  onOpenAvMenu: (anchor: HTMLElement) => void;
}

const ROLE_ORDER: NavRole[] = ['deportista', 'entrenador', 'empresa'];

export function TopNav({
  authUser,
  profile,
  onOpenSearch,
  onOpenNotif,
  onOpenAvMenu,
}: TopNavProps) {
  const pathname = usePathname();
  const router = useLocalizedRouter();
  const storedRole = useActiveRoleStore((s) => s.role);
  const setRole = useActiveRoleStore((s) => s.setRole);
  const ensureInitialized = useActiveRoleStore((s) => s.ensureInitialized);

  useEffect(() => {
    ensureInitialized(authUser?.role);
  }, [authUser?.role, ensureInitialized]);

  const role: NavRole = storedRole ?? navRoleFromUserRole(authUser?.role);
  const sections = topNavForRole(role);
  const active = resolveActiveSection(pathname, sections);

  // Slug de la TEMPORADA activa para las rutas template de la sección Temporada
  // (/season/[seasonSlug]/…). Gate `mounted`: el store persiste la activa y
  // rehidrata tras montar (SSR ≠ cliente) — hasta entonces se renderiza la
  // Variante legacy sin slug (URL puente válida) para no romper la hidratación.
  const currentUserId = authUser?.id ?? null;
  const subject = useSubject();
  const activeSeason = useSubjectActiveSeason(subject, currentUserId);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const seasonSlug = buildSeasonSlug(activeSeason);
  const searchParams = useSearchParams();
  const resolveNavRoute = (route: string): string => {
    let target = route;
    if (target.includes(SEASON_SLUG_TOKEN)) {
      if (!mounted || !seasonSlug) {
        target = target.replace(`/${SEASON_SLUG_TOKEN}`, '');
      } else {
        target = withSeasonSlug(target, seasonSlug);
      }
    }
    return subjectHref(target, searchParams, subject);
  };

  // Estado vacío de la sección "Temporada" (id 'calendario'): el Figma del vacío NO
  // lleva submenú. Cuando NO hay temporadas (lista = 0) se oculta el sub-nav de ESA
  // sección. `useHydrateSeasons` alimenta además el season-store con la lista REAL
  // del servidor (F2) — es el único punto de hidratación de toda el área.
  const isSeasonSection = active?.id === 'calendario';
  const seasonsList = useHydrateSeasons(currentUserId);
  const hideSeasonSubNav =
    isSeasonSection && seasonsList.isSuccess && seasonsList.data.seasons.length === 0;
  const showSubNav = Boolean(active?.sub && active.sub.length > 0) && !hideSeasonSubNav;

  const setHasSubNav = useNavLayoutStore((s) => s.setHasSubNav);
  useEffect(() => {
    setHasSubNav(showSubNav);
  }, [showSubNav, setHasSubNav]);

  const displayName =
    authUser?.username?.trim() ||
    authUser?.email?.trim() ||
    authUser?.display_name?.trim() ||
    'Usuario';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ||
    displayName.slice(0, 2).toUpperCase() ||
    'TV';

  const avRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <header
        className="sticky top-0 z-30 flex flex-col bg-[color:var(--color-surface)]"
        data-component-id="CMP-R007-NAV-TopNav"
      >
        {/* FILA 1 — logo · secciones primarias · acciones */}
        <div className="flex h-[72px] items-center gap-3 border-b border-[color:var(--color-border-soft)] px-4 lg:px-6">
          <Link
            href="/"
            aria-label="TrainingView, ir a inicio"
            className="shrink-0 rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            {/* El wordmark se muestra en móviles mientras haya espacio (>=360px, iPhones/Androids) y solo se oculta en pantallas ultra-estrechas (<360px) para no colisionar con las acciones. */}
            <BrandLockup wordmarkClassName="hidden min-[360px]:inline" />
          </Link>

          {/* Secciones primarias — centradas, scroll horizontal si no caben */}
          <nav
            className="hidden md:flex flex-1 items-center justify-center"
            aria-label="Navegación principal"
            data-component-id="CMP-R007-NAV-Primary"
          >
            <ul className="flex items-center gap-1 overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {sections.map((section) => (
                <li key={section.id}>
                  <PrimaryItem
                    section={section}
                    active={active?.id === section.id}
                    onClick={() => router.push(resolveNavRoute(section.route))}
                  />
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex-1 md:hidden" />

          {/* Acciones a la derecha — buscar · notificaciones · rol · avatar */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden md:block">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Buscar (Cmd+K)"
                className="group flex h-9 w-48 lg:w-64 cursor-pointer items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] pl-3 pr-1.5 transition-all duration-150 hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              >
                <Icon
                  name="search"
                  size={15}
                  className="text-[color:var(--color-text-muted)] transition-colors group-hover:text-[color:var(--color-text-strong)]"
                />
                <span className="flex-1 text-left text-xs font-medium text-[color:var(--color-text-faint)]">
                  Buscar...
                </span>
                <kbd className="hidden lg:inline-flex h-5 items-center rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 font-mono text-[10px] font-medium text-[color:var(--color-text-muted)]">
                  ⌘K
                </kbd>
              </button>
            </div>
            <div className="md:hidden">
              <ActionButton icon="search" label="Buscar (Cmd+K)" onClick={onOpenSearch} />
            </div>
            <ActionButton icon="bell" label="Notificaciones" onClick={onOpenNotif} dot />
            <RoleSwitcher role={role} onChange={setRole} />
            <button
              ref={avRef}
              type="button"
              onClick={() => avRef.current && onOpenAvMenu(avRef.current)}
              aria-label="Menú de usuario"
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-[var(--color-on-primary)] shadow-[0_0_0_1px_var(--color-border)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              style={{
                background:
                  'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
              }}
              data-component-id="CMP-R007-NAV-UserTrigger"
            >
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                initials
              )}
            </button>
          </div>
        </div>

        {/* FILA 2 — sub-navegación contextual (Figma 16884:10673): centrada, icono +
          etiqueta por item, divisores entre grupos, activo = pill lima-soft + borde lima. */}
        {showSubNav && active?.sub && (
          <div
            className="relative hidden h-12 items-center justify-center border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 md:flex lg:px-6"
            data-component-id="CMP-R007-NAV-SubNav"
          >
            {/* Selector de temporada (Figma 17213:17199) — solo en la sección
              Temporada, alineado al margen izquierdo; la sub-nav sigue centrada. */}
            {isSeasonSection && <SeasonSelector userId={currentUserId} subject={subject} />}
            {/* Un único activo: el match MÁS específico. Ver `resolveActiveSubItemId`. */}
            <SubNavList items={active.sub} pathname={pathname} resolveRoute={resolveNavRoute} />
          </div>
        )}
      </header>

      {/* MOBILE BOTTOM NAV */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex flex-col md:hidden shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
        {showSubNav && active?.sub && (
          <nav
            className="flex h-14 items-center justify-center gap-1 overflow-x-auto border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Sub-navegación móvil"
          >
            <div className="flex items-center justify-center gap-1 min-w-fit mx-auto">
              <SubNavListMobile
                items={active.sub}
                pathname={pathname}
                resolveRoute={resolveNavRoute}
              />
            </div>
          </nav>
        )}
        <nav
          className="flex h-[calc(60px+env(safe-area-inset-bottom))] items-center justify-around gap-1 overflow-x-auto border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-2 pb-[env(safe-area-inset-bottom)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Navegación principal móvil"
          data-component-id="CMP-R007-NAV-MobileBottom"
        >
          {sections.map((section) => (
            <PrimaryItem
              key={section.id}
              section={section}
              active={active?.id === section.id}
              onClick={() => router.push(resolveNavRoute(section.route))}
            />
          ))}
        </nav>
      </div>
    </>
  );
}

function SubNavListMobile({
  items,
  pathname,
  resolveRoute,
}: {
  items: NonNullable<TopNavSection['sub']>;
  pathname: string;
  resolveRoute: (route: string) => string;
}) {
  const activeId = resolveActiveSubItemId(pathname, items);
  return (
    <>
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <Link
            key={item.id}
            href={resolveRoute(item.route)}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              // `shrink-0`: dentro de un carril que se desliza, un elemento que puede
              // encogerse lo hace hasta partir su propio rótulo en vez de dejar que la
              // barra se desplace.
              'group flex shrink-0 flex-col items-center justify-center gap-1 rounded-[var(--radius-lg)] border px-3 py-1.5 transition text-center',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
              isActive
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)]'
                : 'border-transparent hover:bg-[color:var(--color-surface-muted)]',
            )}
          >
            <Icon
              name={item.icon}
              size={20}
              strokeWidth={1.75}
              className="text-[color:var(--color-text-strong)]"
            />
            <span
              className={cn(
                'whitespace-nowrap text-2xs leading-none text-center',
                isActive
                  ? 'font-bold text-[color:var(--color-text-strong)]'
                  : 'font-medium text-[color:var(--color-text-muted)] group-hover:text-[color:var(--color-text-strong)]',
              )}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </>
  );
}

function SubNavList({
  items,
  pathname,
  resolveRoute,
}: {
  items: NonNullable<TopNavSection['sub']>;
  pathname: string;
  /** El token [seasonSlug] se resuelve arriba, donde vive la temporada activa. */
  resolveRoute: (route: string) => string;
}) {
  const activeId = resolveActiveSubItemId(pathname, items);
  return (
    <ul className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <li key={item.id} className="flex items-center">
            {item.dividerBefore && (
              <span
                className="mx-2 h-5 w-px shrink-0 bg-[color:var(--color-border)]"
                aria-hidden="true"
              />
            )}
            <Link
              href={resolveRoute(item.route)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-pill)] border px-2.5 text-sm transition sm:px-3.5',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                isActive
                  ? 'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)] font-semibold text-[color:var(--color-text-strong)]'
                  : 'border-transparent font-medium text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
            >
              <Icon name={item.icon} size={15} strokeWidth={1.75} />
              {/* Móvil: solo icono (el texto se oculta para que la sub-nav quepa). */}
              <span className="hidden sm:inline">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function PrimaryItem({
  section,
  active,
  onClick,
}: {
  section: TopNavSection;
  active: boolean;
  onClick: () => void;
}) {
  // Figma R007 (11591:2034): el ítem COMPLETO (icono arriba + etiqueta debajo)
  // va envuelto en una caja con BORDE lima + fondo blanco cuando está activo.
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        // `shrink-0` por lo mismo que en la sub-navegación móvil: en un carril que se
        // desliza, encogerse parte el rótulo en vez de desplazar la barra.
        'group flex shrink-0 flex-col items-center gap-1 rounded-[var(--radius-lg)] border px-2.5 py-1 md:px-3 md:py-1.5 transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
        active
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)]'
          : 'border-transparent hover:bg-[color:var(--color-surface-muted)]',
      )}
      data-component-id={`CMP-R007-NAV-Item-${section.id}`}
    >
      <Icon
        name={section.icon}
        size={20}
        strokeWidth={1.75}
        className="text-[color:var(--color-text-strong)]"
      />
      <span
        className={cn(
          'whitespace-nowrap text-2xs leading-none',
          active
            ? 'font-bold text-[color:var(--color-text-strong)]'
            : 'font-medium text-[color:var(--color-text-muted)] group-hover:text-[color:var(--color-text-strong)]',
        )}
      >
        {section.label}
      </span>
    </button>
  );
}

function ActionButton({
  icon,
  label,
  onClick,
  dot,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  dot?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] transition hover:bg-[color:var(--color-border-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
    >
      <Icon name={icon} size={16} />
      {dot && (
        <span
          className="absolute right-2 top-2 h-2 w-2 rounded-full border border-[color:var(--color-surface)] bg-[color:var(--color-danger)]"
          aria-hidden="true"
        />
      )}
    </button>
  );
}

// Selector de temporada de la sub-nav (Figma 17213:17199): pill con icono de
// personitas + nombre de la temporada activa + chevron. Lista las temporadas del
// SERVIDOR (season-store, hidratado desde `GET season/list` — F2); al elegir una
// la ACTIVA (setActiveSeason arrastra el árbol del creator, preservando el de la
// anterior) y navega al MISMO subpath actual bajo el slug de la nueva
// (/season/<slug>/<subpath>); fuera de la sección → …/plan.
function SeasonSelector({ userId, subject }: { userId: string | null; subject: Subject }) {
  const router = useLocalizedRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [deleteModalSeasonId, setDeleteModalSeasonId] = useState<string | null>(null);

  const { id: activeId, name: activeName } = useSubjectActiveSeason(subject, userId);
  const planningText = useDict(PLANNING_DICTIONARIES).seasons;
  const seasons = useSubjectSeasons(subject, userId);
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);
  const upsertSeason = useSeasonStore((s) => s.upsertSeason);
  const removeSeason = useSeasonStore((s) => s.removeSeason);
  const { isCoach } = useViewerRole();
  const athletesQuery = useAthletesQuery();
  const groupsQuery = useAthleteGroupsQuery();

  const createMutation = useCreateSeasonMutation({
    onSuccess: (created) => {
      upsertSeason({
        id: created.id,
        name: created.name,
        sportId: created.sport_id ?? undefined,
        athlete_id: created.athlete_id,
        group_id: created.group_id,
      });
      setActiveSeason(created.id);
      const base = withSeasonSlug(ROUTES.app.season.bySeason.plan(), buildSeasonSlug(created));

      const newSubject: Subject = created.athlete_id
        ? { kind: 'athlete', id: created.athlete_id }
        : created.group_id
          ? { kind: 'group', id: created.group_id }
          : { kind: 'self' };

      router.push(subjectHref(base, searchParams, newSubject));
      setNewModalOpen(false);
    },
  });

  const deleteMutation = useDeleteSeasonMutation({
    onSuccess: () => {
      if (deleteModalSeasonId) {
        removeSeason(deleteModalSeasonId);
      }
      const remainingSeasons = seasons.filter((s) => s.id !== deleteModalSeasonId);
      if (remainingSeasons.length === 0) {
        setDeleteModalSeasonId(null);
        router.push(subjectHref(ROUTES.app.season.bySeason(), searchParams, subject));
        return;
      }
      if (deleteModalSeasonId === activeId) {
        const nextActive = remainingSeasons[0] || {
          id: DEFAULT_SEASON_ID,
          name: '',
          sport: 'running',
        };
        setActiveSeason(nextActive.id);
        const base = withSeasonSlug(ROUTES.app.season.bySeason.plan(), buildSeasonSlug(nextActive));
        router.push(subjectHref(base, searchParams, subject));
      }
      setDeleteModalSeasonId(null);
    },
  });

  return (
    <div className="absolute left-4 hidden md:block lg:left-6">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Seleccionar temporada"
            className="group/season flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-2 transition hover:border-[color:var(--color-text-faint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <Icon name="users" size={15} className="text-[color:var(--color-text-muted)]" />
            <span className="max-w-[220px] truncate text-base font-semibold text-[color:var(--color-text-strong)]">
              {activeName}
            </span>
            <Icon
              name="chevron"
              size={13}
              className={cn(
                'rotate-90 text-[color:var(--color-text-muted)] transition-transform',
                open && '-rotate-90',
              )}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={6} className="w-64 p-1.5">
          <ul aria-label="Temporadas disponibles" className="flex flex-col gap-0.5">
            {seasons.map((p) => (
              <SeasonRow
                key={p.id}
                season={p}
                isActive={p.id === activeId}
                subject={subject}
                setOpen={setOpen}
                setDeleteModalSeasonId={setDeleteModalSeasonId}
              />
            ))}
          </ul>
          <div className="my-1.5 h-px bg-[color:var(--color-border-soft)]" />
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setNewModalOpen(true);
            }}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm font-bold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] transition-colors focus:outline-none"
          >
            <Icon name="plus" size={14} className="text-[color:var(--color-text-strong)]" />
            {planningText.new_season}
          </button>
        </PopoverContent>
      </Popover>

      <NewSeasonModal
        open={newModalOpen}
        onOpenChange={setNewModalOpen}
        submitting={createMutation.isPending}
        submitError={createMutation.error}
        initialAthleteId={subject.kind === 'athlete' ? subject.id : null}
        initialGroupId={subject.kind === 'group' ? subject.id : null}
        athletes={athletesQuery.data?.athletes?.map((a) => ({
          id: a.id,
          name: a.name,
        }))}
        groups={groupsQuery.data?.groups?.map((g) => ({
          id: g.id,
          name: g.name,
          countBadge: `+${g.memberCount}`,
        }))}
        isCoach={isCoach}
        onSubmit={(body) => createMutation.mutate(body)}
      />

      <DeleteSeasonModal
        seasonId={deleteModalSeasonId}
        open={deleteModalSeasonId !== null}
        onOpenChange={(op) => {
          if (!op) setDeleteModalSeasonId(null);
        }}
        submitting={deleteMutation.isPending}
        submitError={deleteMutation.isError}
        onConfirm={(id) => deleteMutation.mutate(id)}
      />
    </div>
  );
}

function isTrainingExploreRoute(pathname: string): boolean {
  return [
    ROUTES.app.training.explore(),
    ROUTES.app.training.seasons(),
    ROUTES.app.training.planifications(),
    ROUTES.app.training.activities(),
  ].some((route) => isRouteActive(pathname, route));
}

function RoleSwitcher({ role, onChange }: { role: NavRole; onChange: (r: NavRole) => void }) {
  const router = useLocalizedRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const createdProfiles = useActiveRoleStore((s) => s.createdProfiles);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 text-sm font-medium text-[color:var(--color-text)] transition hover:bg-[color:var(--color-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        data-component-id="CMP-R007-NAV-RoleSwitcher"
      >
        <Icon name="users" size={15} className="text-[color:var(--color-text-muted)]" />
        <span className="hidden sm:inline">{NAV_ROLE_LABEL[role]}</span>
        <Icon
          name="chevron"
          size={12}
          className={cn('rotate-90 transition-transform', open && '-rotate-90')}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-48 overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
        >
          <p className="px-3 pb-1 pt-2.5 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Cambiar de modo
          </p>
          <ul className="p-1.5 pt-0.5">
            {ROLE_ORDER.map((r) => {
              const isActive = r === role;
              const isCreated = Boolean(createdProfiles[r]);

              return (
                <li key={r}>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    onClick={() => {
                      setOpen(false);
                      if (isCreated) {
                        onChange(r);
                      } else {
                        if (r === 'deportista') {
                          router.push(ROUTES.onboarding.welcome());
                        } else if (r === 'entrenador') {
                          router.push(ROUTES.onboarding.pro());
                        } else if (r === 'empresa') {
                          router.push(ROUTES.onboarding.business());
                        }
                      }
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-[var(--radius-md)] px-2.5 py-2 text-sm transition',
                      isActive
                        ? 'bg-[color:var(--color-accent-soft)] font-semibold text-[color:var(--color-text-strong)]'
                        : isCreated
                          ? 'text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]'
                          : 'bg-[color:var(--color-surface-muted)]/40 text-[color:var(--color-text-muted)] opacity-70 hover:bg-[color:var(--color-surface-muted)] hover:opacity-100',
                    )}
                  >
                    <span>{NAV_ROLE_LABEL[r]}</span>
                    {isActive ? (
                      <Icon name="check" size={14} className="text-[color:var(--color-primary)]" />
                    ) : !isCreated ? (
                      <span className="rounded border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-muted)]">
                        + Crear
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function SeasonRow({
  season,
  isActive,
  subject,
  setOpen,
  setDeleteModalSeasonId,
}: {
  season: { id: string; name: string };
  isActive: boolean;
  subject: Subject;
  setOpen: (open: boolean) => void;
  setDeleteModalSeasonId: (id: string) => void;
}) {
  const router = useLocalizedRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);
  const updateMutation = useUpdateSeasonMutation();
  const { data: seasonList } = useSeasonListQuery(null);
  const fullSeason = seasonList?.seasons.find((s) => s.id === season.id);
  const { data: visibility, isLoading: visLoading } = useSeasonVisibilityQuery(season.id);
  const visibilityMutation = useSetSeasonVisibilityMutation({
    seasonId: season.id,
  });

  const handleSelect = () => {
    setOpen(false);
    setActiveSeason(season.id);
    const subpath = extractSeasonSubpath(pathname ?? '') ?? 'plan';
    const base = withSeasonSlug(ROUTES.app.season.bySeason(), buildSeasonSlug(season as any));
    router.push(subjectHref(`${base}/${subpath}`, searchParams, subject));
  };

  const [renameOpen, setRenameOpen] = useState(false);
  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRenameOpen(true);
  };

  const handleConfirmRename = (newName: string) => {
    if (fullSeason) {
      updateMutation.mutate(
        { id: season.id, body: { ...fullSeason, name: newName } },
        {
          onSuccess: () => setRenameOpen(false),
        },
      );
    } else {
      toast.error('No se puede renombrar ahora, cargando datos...');
    }
  };

  const handleToggleVisibility = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (visibility) {
      visibilityMutation.mutate(!visibility.isPublic);
    }
  };

  return (
    <li aria-selected={isActive}>
      <RenameSeasonModal
        open={renameOpen}
        onOpenChange={setRenameOpen}
        defaultName={season.name}
        saving={updateMutation.isPending}
        onConfirm={handleConfirmRename}
      />
      <div className="group/row flex items-center justify-between rounded-[var(--radius-md)] px-1 hover:bg-[color:var(--color-surface-muted)]">
        <button
          type="button"
          onClick={handleSelect}
          className={cn(
            'flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left text-sm font-medium transition rounded-[var(--radius-md)]',
            isActive
              ? 'bg-[color:var(--color-accent-soft)] text-[color:var(--color-text-strong)]'
              : 'text-[color:var(--color-text)]',
          )}
        >
          <span className="min-w-0 flex-1 truncate">{season.name}</span>
          {visLoading ? (
            <Icon
              name="loader"
              size={14}
              className="text-[color:var(--color-text-muted)] animate-spin shrink-0"
            />
          ) : visibility ? (
            <Icon
              name={visibility.isPublic ? 'unlock' : 'lock'}
              size={12}
              className="text-[color:var(--color-text-muted)] shrink-0"
              aria-label={visibility.isPublic ? 'Pública' : 'Privada'}
            />
          ) : null}
          {isActive && (
            <Icon
              name="check"
              size={14}
              className="text-[color:var(--color-text-strong)] shrink-0"
            />
          )}
        </button>
        <div className="flex items-center opacity-0 group-hover/row:opacity-100 transition focus-within:opacity-100">
          <button
            type="button"
            onClick={handleToggleVisibility}
            aria-label={visibility?.isPublic ? 'Hacer privada' : 'Hacer pública'}
            title={visibility?.isPublic ? 'Cambiar a privada' : 'Cambiar a pública'}
            disabled={visibilityMutation.isPending || visLoading}
            className="p-1.5 rounded-md hover:bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition disabled:opacity-50"
          >
            <Icon name={visibility?.isPublic ? 'eye' : 'eye-off'} size={13} />
          </button>
          <button
            type="button"
            onClick={handleEdit}
            aria-label={`Editar temporada ${season.name}`}
            className="p-1.5 rounded-md hover:bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition"
          >
            <Icon name="pencil" size={13} />
          </button>
          {!isActive && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDeleteModalSeasonId(season.id);
              }}
              aria-label={`Eliminar temporada ${season.name}`}
              className="p-1.5 rounded-md hover:bg-red-50 text-slate-400 hover:text-red-600 transition focus:opacity-100"
            >
              <Icon name="trash" size={13} />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
