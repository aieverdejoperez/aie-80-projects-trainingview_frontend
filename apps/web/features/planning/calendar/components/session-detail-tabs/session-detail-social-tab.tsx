'use client';

import { Button } from '@/shared/ui';
import { Camera, ChevronRight, Heart, Link, Send, Share2, UserPlus } from 'lucide-react';
import { useState } from 'react';

const ENABLE_SOCIAL_TAB = false;

export function SessionDetailSocialTab() {
  const [liked, setLiked] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState([
    {
      id: '1',
      name: 'Sergi',
      text: '¡Bestial ese PR en el repecho! 💪',
      time: 'hace 2 h',
      avatar: 'S',
      bg: 'bg-slate-800',
    },
    {
      id: '2',
      name: 'Martí',
      text: 'La semana que viene te llevo yo la rueda 😃',
      time: 'hace 1 h',
      avatar: 'MV',
      bg: 'bg-emerald-600',
    },
  ]);

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    setComments((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: 'Martí',
        text: commentText.trim(),
        time: 'ahora',
        avatar: 'MV',
        bg: 'bg-emerald-600',
      },
    ]);
    setCommentText('');
  };

  if (!ENABLE_SOCIAL_TAB) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-12 text-center shadow-xs"
        data-component-id="CMP-SessionDetailSocialTab"
      >
        <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
          Pestaña social no disponible
        </span>
        <p className="max-w-md text-xs font-medium text-[color:var(--color-text-faint)] leading-relaxed">
          Las funciones comunitarias y clasificaciones sociales están desactivadas.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSocialTab">
      {/* Top Heart Rate / Power Zones Legend Bar */}
      <div className="flex flex-col gap-2 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          <div
            className="h-full bg-[color:var(--color-zone-1)]"
            style={{ width: '12%' }}
            title="Z1 12%"
          />
          <div
            className="h-full bg-[color:var(--color-zone-2)]"
            style={{ width: '34%' }}
            title="Z2 34%"
          />
          <div
            className="h-full bg-[color:var(--color-zone-3)]"
            style={{ width: '28%' }}
            title="Z3 28%"
          />
          <div
            className="h-full bg-[color:var(--color-zone-4)]"
            style={{ width: '19%' }}
            title="Z4 19%"
          />
          <div
            className="h-full bg-[color:var(--color-zone-5)]"
            style={{ width: '7%' }}
            title="Z5 7%"
          />
        </div>

        <div className="flex items-center justify-between text-3xs font-extrabold flex-wrap gap-2 pt-1">
          <div className="flex items-center gap-4 flex-wrap text-[color:var(--color-text-strong)]">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[color:var(--color-zone-1)]" /> Z1
              Recuperación <b className="text-[color:var(--color-text-strong)]">12%</b>{' '}
              <span className="text-[color:var(--color-text-faint)]">19:14</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[color:var(--color-zone-2)]" /> Z2 Fondo{' '}
              <b className="text-[color:var(--color-text-strong)]">34%</b>{' '}
              <span className="text-[color:var(--color-text-faint)]">54:26</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[color:var(--color-zone-3)]" /> Z3 Tempo{' '}
              <b className="text-[color:var(--color-text-strong)]">28%</b>{' '}
              <span className="text-[color:var(--color-text-faint)]">44:52</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[color:var(--color-zone-4)]" /> Z4 Umbral{' '}
              <b className="text-[color:var(--color-text-strong)]">19%</b>{' '}
              <span className="text-[color:var(--color-text-faint)]">30:25</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[color:var(--color-zone-5)]" /> Z5 VO₂ máx{' '}
              <b className="text-[color:var(--color-text-strong)]">7%</b>{' '}
              <span className="text-[color:var(--color-text-faint)]">11:16</span>
            </span>
          </div>

          <Button
            eventId="planning.calendar.session_detail.change_tab"
            variant="ghost"
            size="sm"
            className="text-3xs font-extrabold text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] underline p-0 h-auto"
          >
            Ver análisis completo
          </Button>
        </div>
      </div>

      {/* Hero Social Activity Card */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Map Preview Thumbnail */}
            <div className="relative flex h-20 w-32 shrink-0 items-center justify-center rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden">
              <svg className="h-full w-full" viewBox="0 0 120 70" fill="none">
                <path
                  d="M 15 55 Q 35 15 65 35 T 105 15"
                  stroke="var(--color-primary)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute bottom-1.5 left-1.5 rounded-md bg-[color:var(--color-surface)]/90 px-1.5 py-0.5 text-3xs font-black text-slate-800 shadow-2xs">
                3,6 vueltas
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-base font-extrabold text-[color:var(--color-text-strong)]">
                Laura Pons completó este circuito
              </span>
              <div className="flex items-center gap-2 flex-wrap text-3xs font-extrabold text-[color:var(--color-text-muted)]">
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1">
                  61,2 km
                </span>
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1">
                  2:28:40
                </span>
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1">
                  486 m+
                </span>
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1">
                  ayer · 9:15
                </span>
                <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-1 text-[color:var(--color-on-primary)] font-black">
                  1 PR
                </span>
              </div>

              {/* Likes & Avatar Row */}
              <div className="flex items-center gap-2 pt-1">
                <div className="flex -space-x-2 overflow-hidden">
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-purple-600 text-4xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                    S
                  </span>
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-600 text-4xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                    L
                  </span>
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-blue-600 text-4xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                    M
                  </span>
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-amber-600 text-4xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                    A
                  </span>
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-slate-700 text-4xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                    +19
                  </span>
                </div>
                <span className="text-3xs font-semibold text-[color:var(--color-text-muted)]">
                  12 me gusta · dale ánimos por su primer PR aquí
                </span>
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              eventId="planning.calendar.session_detail.like_activity"
              variant="primary"
              size="sm"
              onClick={() => setLiked(!liked)}
              className={`rounded-full px-4 py-2 text-xs font-black border-0 shadow-2xs transition ${
                liked
                  ? 'bg-rose-500 text-white'
                  : 'bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] hover:opacity-90'
              }`}
            >
              <Heart size={14} className={liked ? 'fill-white' : ''} />{' '}
              {liked ? 'Te gusta' : 'Me gusta'}
            </Button>
            <Button
              eventId="planning.calendar.session_detail.share_activity"
              variant="ghost"
              size="sm"
              className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] shadow-2xs"
            >
              <Share2 size={14} /> Compartir
            </Button>
          </div>
        </div>

        {/* Comments Section */}
        <div className="flex flex-col gap-2.5 border-t border-[color:var(--color-border-soft)] pt-3">
          {comments.map((comment) => (
            <div key={comment.id} className="flex items-start justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full ${comment.bg} text-3xs font-black text-white`}
                >
                  {comment.avatar}
                </span>
                <span className="font-bold text-[color:var(--color-text-strong)]">
                  {comment.name}
                </span>
                <span className="font-medium text-[color:var(--color-text-strong)]">
                  {comment.text}
                </span>
              </div>
              <span className="text-3xs font-semibold text-[color:var(--color-text-faint)] shrink-0">
                {comment.time}
              </span>
            </div>
          ))}

          {/* Add Comment Input */}
          <div className="flex items-center gap-2 pt-1">
            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-3xs font-black text-white">
              MV
            </span>
            <div className="flex w-full items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-1.5">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                placeholder="Añade un comentario..."
                className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddComment}
                className="flex size-6 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] shrink-0 hover:opacity-90 transition"
              >
                <Send size={12} className="ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fotos de la Salida Card */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
        <div className="flex items-center justify-between text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
          <span>FOTOS DE LA SALIDA · 12</span>
          <span>Las fotos se comparten con quien tenga acceso a la actividad</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="h-24 rounded-2xl bg-slate-200 border border-slate-300 overflow-hidden relative">
            <svg className="h-full w-full" viewBox="0 0 100 60" fill="none">
              <path
                d="M 0 40 Q 30 20 60 40 T 100 20 L 100 60 L 0 60 Z"
                fill="var(--color-border-soft)"
              />
            </svg>
          </div>
          <div className="h-24 rounded-2xl bg-slate-200 border border-slate-300 overflow-hidden relative">
            <svg className="h-full w-full" viewBox="0 0 100 60" fill="none">
              <path d="M 0 50 Q 50 10 100 30 L 100 60 L 0 60 Z" fill="var(--color-border)" />
            </svg>
          </div>
          <div className="h-24 rounded-2xl bg-slate-200 border border-slate-300 overflow-hidden relative">
            <svg className="h-full w-full" viewBox="0 0 100 60" fill="none">
              <rect x="45" y="0" width="10" height="60" fill="var(--color-text-faint)" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-black text-white">
              +9
            </span>
          </div>
          <button
            type="button"
            className="flex h-24 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] hover:border-[color:var(--color-text-muted)] transition"
          >
            <Camera size={20} />
            <span className="text-3xs font-extrabold">Añadir foto</span>
          </button>
        </div>
      </div>

      {/* Bottom Grid: Leaderboard + Compañeros de Ruta */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
        {/* Leaderboard Card */}
        <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
                VUELTA MÁS RÁPIDA · CIRCUITO PALMA-BINISSALEM
              </span>
              <div className="flex items-center gap-2 text-3xs font-extrabold text-[color:var(--color-text-muted)]">
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5">
                  17,0 km por vuelta
                </span>
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5">
                  138 m+ por vuelta
                </span>
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5">
                  4 pasadas hoy
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {[
              {
                rank: '1',
                name: 'Martí Verdejo',
                sub: 'Vuelta 3 · esta actividad',
                time: '38:05',
                badge: 'PR',
                avatar: 'MV',
                isSelf: true,
              },
              {
                rank: '2',
                name: 'Sergi Costa',
                sub: 'hace 3 días',
                time: '38:40',
                badge: '+0:35',
                avatar: 'S',
                isSelf: false,
              },
              {
                rank: '3',
                name: 'Laura Pons',
                sub: 'hace 1 semana',
                time: '39:12',
                badge: '+1:07',
                avatar: 'L',
                isSelf: false,
              },
              {
                rank: '4',
                name: 'Marc Ferrer',
                sub: 'hace 2 semanas',
                time: '40:01',
                badge: '+1:56',
                avatar: 'M',
                isSelf: false,
              },
            ].map((row) => (
              <div
                key={row.rank}
                className={`flex items-center justify-between rounded-2xl p-3 transition ${
                  row.isSelf
                    ? 'bg-[color:var(--color-surface-muted)] font-bold'
                    : 'hover:bg-[color:var(--color-surface-muted)]/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-black text-[color:var(--color-text-faint)] w-4 text-center">
                    {row.rank}
                  </span>
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-slate-800 text-xs font-black text-white">
                    {row.avatar}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                      {row.name}
                    </span>
                    <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                      {row.sub}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                    {row.time}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-4xs font-black uppercase ${
                      row.badge === 'PR'
                        ? 'bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] shadow-2xs'
                        : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] border border-[color:var(--color-border-soft)]'
                    }`}
                  >
                    {row.badge}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center border-t border-[color:var(--color-border-soft)]">
            <button
              type="button"
              className="text-xs font-extrabold text-[color:var(--color-text-strong)] hover:underline inline-flex items-center gap-1"
            >
              Ver clasificación completa · 128 ciclistas <ChevronRight size={14} />
            </button>
          </div>
        </div>

        {/* Compañeros de Ruta Card (Right Column) */}
        <div className="flex flex-col gap-5 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex flex-col gap-1">
            <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
              COMPAÑEROS DE RUTA
            </span>
            <p className="text-xs font-medium text-[color:var(--color-text-muted)] leading-relaxed">
              Comparte el circuito o invita a tu grupo a rodarlo contigo la próxima vez.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex -space-x-2 overflow-hidden">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-purple-600 text-3xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                S
              </span>
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-600 text-3xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                L
              </span>
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-blue-600 text-3xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                M
              </span>
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-slate-700 text-3xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                +5
              </span>
            </div>
            <span className="text-3xs font-semibold text-[color:var(--color-text-muted)]">
              8 compañeros han completado esta ruta
            </span>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <Button
              eventId="planning.calendar.session_detail.invite_route"
              variant="primary"
              size="md"
              className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] font-extrabold text-xs border-0 shadow-2xs hover:opacity-90 transition py-2.5 flex items-center justify-center gap-2"
            >
              <UserPlus size={15} /> Invitar a la ruta
            </Button>
            <Button
              eventId="planning.calendar.session_detail.copy_route_link"
              variant="ghost"
              size="md"
              className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] font-extrabold text-xs shadow-2xs hover:bg-[color:var(--color-surface-muted)] py-2.5 flex items-center justify-center gap-2"
            >
              <Link size={15} /> Copiar enlace de la ruta
            </Button>
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-[color:var(--color-border-soft)]">
            <span className="text-4xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-widest">
              PRÓXIMA SALIDA GRUPAL
            </span>
            <div className="flex items-center justify-between rounded-2xl bg-[color:var(--color-surface-muted)] p-3">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                  Sábado · 8:00 · Palma centro
                </span>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                  3 confirmados · mismo circuito
                </span>
              </div>
              <button
                type="button"
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)]"
              >
                Unirme
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
