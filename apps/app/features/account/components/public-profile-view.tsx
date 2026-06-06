'use client';

// figma-frame: R021
// public-profile-view.tsx — visual PURO del perfil público. Recibe props; NO importa api/
// (B8). v0 estructura-antes-de-mockup.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { PublicProfileViewProps } from './public-profile-view-props';

export function PublicProfileView({
  profile,
  loading,
  error,
  pendingFollow,
  onToggleFollow,
}: PublicProfileViewProps) {
  if (loading) {
    return (
      <div className="mx-auto max-w-[760px]">
        <div className="h-[220px] animate-pulse rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-[760px] rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-16 text-center text-[13px] text-[color:var(--color-text-muted)]">
        No se pudo cargar este perfil.
      </div>
    );
  }

  const initials = (profile.display_name || profile.handle).slice(0, 2).toUpperCase();
  const location = [profile.city, profile.country].filter(Boolean).join(', ');

  return (
    <div
      data-page-id="PAGE-R021-public-profile"
      data-figma-frame="R021"
      className="mx-auto flex max-w-[760px] flex-col gap-5"
    >
      <Card>
        <CardBody className="flex flex-col gap-5">
          <div className="flex items-start gap-4">
            {profile.avatar_url ? (
              // biome-ignore lint/nursery/noImgElement: avatar remoto v0; next/image llega con el diseño
              <img
                src={profile.avatar_url}
                alt={profile.display_name}
                className="h-20 w-20 rounded-2xl object-cover"
              />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[image:linear-gradient(135deg,var(--color-primary),var(--color-primary-deep))] text-[24px] font-bold text-white">
                {initials}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                {profile.display_name}
              </h2>
              <div className="font-mono text-[12.5px] text-[color:var(--color-text-faint)]">
                @{profile.handle}
                {location ? ` · ${location}` : ''}
              </div>
              {profile.bio && (
                <p className="mt-2 text-[13.5px] leading-[1.5] text-[color:var(--color-text-muted)]">
                  {profile.bio}
                </p>
              )}
            </div>
            {!profile.is_self && (
              <Button
                eventId="profile.public.follow"
                eventProps={{ action: profile.is_following ? 'unfollow' : 'follow' }}
                variant={profile.is_following ? 'ghost' : 'primary'}
                size="sm"
                loading={pendingFollow}
                onClick={onToggleFollow}
              >
                {profile.is_following ? 'Siguiendo' : 'Seguir'}
              </Button>
            )}
          </div>

          <div className="flex gap-6 border-t border-[color:var(--color-border-soft)] pt-4">
            <Stat label="Seguidores" value={profile.followers_count} />
            <Stat label="Siguiendo" value={profile.following_count} />
            <Stat label="Entrenos" value={profile.workouts_count} />
          </div>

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
            <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
              Logros
            </h3>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {profile.badges.map((badge) => (
                <li
                  key={badge.code}
                  className="flex items-center gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3"
                >
                  <span className="text-[20px]">{badge.icon}</span>
                  <span className="truncate text-[12.5px] font-medium text-[color:var(--color-text)]">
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

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col">
      <span className="text-[18px] font-semibold text-[color:var(--color-text-strong)]">
        {value.toLocaleString('es-ES')}
      </span>
      <span className="text-[11.5px] text-[color:var(--color-text-faint)]">{label}</span>
    </div>
  );
}
