'use client';

// figma-frame: /u
// public-profile-view.tsx — visual PURO del perfil público. Recibe props; NO importa api/
// (B8). v0 estructura-antes-de-mockup.

import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { KpiStrip } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { PublicProfileViewProps } from './public-profile-view-props';

export function PublicProfileView({
  profile,
  loading,
  error,
  pendingFollow,
  onToggleFollow,
}: PublicProfileViewProps) {
  const t = useDict(ACCOUNT_DICTIONARIES).public_profile;

  if (loading) {
    return (
      <div className="w-full">
        <div className="h-[220px] animate-pulse rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="w-full rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-16 text-center text-sm text-[color:var(--color-text-muted)]">
        {t.load_error}
      </div>
    );
  }

  const initials = (profile.display_name || profile.handle).slice(0, 2).toUpperCase();
  const location = [profile.city, profile.country].filter(Boolean).join(', ');

  return (
    <div
      data-page-id="PAGE-R021-public-profile"
      data-figma-frame="R021"
      className="flex w-full flex-col gap-5"
    >
      <Card>
        <CardBody className="flex flex-col gap-5">
          <div className="flex items-start gap-4">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name}
                className="h-20 w-20 rounded-2xl object-cover"
              />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[image:linear-gradient(135deg,var(--color-primary),var(--color-primary-deep))] text-2xl font-bold text-white">
                {initials}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
                {profile.display_name}
              </h2>
              <div className="font-mono text-xs text-[color:var(--color-text-faint)]">
                @{profile.handle}
                {location ? ` · ${location}` : ''}
              </div>
              {profile.bio && (
                <p className="mt-2 text-sm leading-normal text-[color:var(--color-text-muted)]">
                  {profile.bio}
                </p>
              )}
            </div>
            {!profile.is_self && (
              <Button
                eventId="profile.public.follow"
                eventProps={{
                  action: profile.is_following ? 'unfollow' : 'follow',
                }}
                variant={profile.is_following ? 'ghost' : 'primary'}
                size="sm"
                loading={pendingFollow}
                onClick={onToggleFollow}
              >
                {profile.is_following ? t.following : t.follow}
              </Button>
            )}
          </div>

          {/* SEGUIDORES · SIGUIENDO · ENTRENOS. Eran tres cifras a pelo colgando de un
              `border-t`, con `gap-6` fijo: sin caja ni filete entre ellas, «1.240» y
              «Seguidores» de una columna quedaban a la misma distancia del «312» de la
              siguiente que de su propio rótulo, así que a partir de cuatro dígitos había
              que emparejar número y etiqueta a ojo. Y con `gap-6` en vez de reparto, las
              tres se apelotonaban a la izquierda de una tarjeta ancha. La banda pone un
              filete entre celdas —que es lo que faltaba— y reparte el ancho.
              El rótulo del grupo va literal: el diccionario de cuenta sólo tiene las tres
              etiquetas de celda, no una que nombre la banda, y vive fuera de la feature. */}
          <KpiStrip
            ariaLabel="Resumen del perfil"
            items={[
              {
                key: 'followers',
                label: t.stat_followers,
                value: profile.followers_count.toLocaleString('es-ES'),
              },
              {
                key: 'following',
                label: t.stat_following,
                value: profile.following_count.toLocaleString('es-ES'),
              },
              {
                key: 'workouts',
                label: t.stat_workouts,
                value: profile.workouts_count.toLocaleString('es-ES'),
              },
            ]}
          />

          {profile.primary_sports.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {profile.primary_sports.map((sport) => (
                <Pill key={sport} tone="primary" variant="outline">
                  {sport}
                </Pill>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {profile.badges.length > 0 && (
        <Card>
          <CardBody>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
              {t.badges_title}
            </h3>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {profile.badges.map((badge) => (
                <li
                  key={badge.code}
                  className="flex items-center gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3"
                >
                  <span className="text-xl">{badge.icon}</span>
                  <span className="truncate text-xs font-medium text-[color:var(--color-text)]">
                    {badge.label}
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
