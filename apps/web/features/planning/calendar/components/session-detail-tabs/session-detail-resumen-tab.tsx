'use client';

import { Button, type SportGlyphName } from '@/shared/ui';
import { Send } from 'lucide-react';
import { useState } from 'react';
import type {
  SessionCommentDto,
  SessionDetailDto,
  SessionLapDto,
} from '../session-detail-ui-types';

interface SessionDetailResumenTabProps {
  session?: SessionDetailDto | null;
  /** Opcional: un deporte que el FE no reconoce se presenta sin pictograma, no con otro. */
  sportName?: SportGlyphName;
  sportColor: string;
}

export function SessionDetailResumenTab({
  session,
  sportName,
  sportColor,
}: SessionDetailResumenTabProps) {
  const [commentInput, setCommentInput] = useState('');

  const lapsData = session?.laps || [
    {
      lapNumber: 1,
      name: 'Vuelta 1',
      durationFormatted: '41:30',
      distanceKm: 17.0,
      avgSpeedKmh: 24.6,
      avgPowerWatts: 165,
      zoneDistribution: [15, 45, 25, 10, 5],
    },
    {
      lapNumber: 2,
      name: 'Vuelta 2',
      durationFormatted: '39:10',
      distanceKm: 17.0,
      avgSpeedKmh: 26.0,
      avgPowerWatts: 172,
      zoneDistribution: [10, 55, 20, 10, 5],
    },
    {
      lapNumber: 3,
      name: 'Vuelta 3',
      durationFormatted: '38:05',
      distanceKm: 17.0,
      avgSpeedKmh: 26.8,
      avgPowerWatts: 182,
      zoneDistribution: [5, 30, 35, 25, 5],
    },
    {
      lapNumber: 4,
      name: 'Vuelta 4',
      durationFormatted: '41:28',
      distanceKm: 16.9,
      avgSpeedKmh: 24.5,
      avgPowerWatts: 149,
      zoneDistribution: [20, 40, 25, 10, 5],
    },
  ];

  const commentsData = session?.comments || [
    {
      id: '1',
      authorName: 'Sergi Costa · Entrenador',
      authorRole: 'trainer',
      timeAgo: 'hace 2 h',
      text: 'Gran trabajo en los intervalos. Mantén la cadencia por encima de 90 en el tramo llano — se nota cuando el viento aprieta.',
      avatarInitials: 'S',
    },
    {
      id: '2',
      authorName: session?.athlete?.name || 'Martí Verdejo',
      authorRole: 'athlete',
      timeAgo: 'hace 1 h',
      text: 'Sensaciones muy buenas. Las piernas respondieron en la última vuelta, aunque el tramo de costa con viento costó.',
      avatarInitials: session?.athlete?.initials || 'MV',
    },
    {
      id: '3',
      authorName: 'Sergi Costa · Entrenador',
      authorRole: 'trainer',
      timeAgo: 'hace 40 min',
      text: 'Perfecto. El viernes repetimos con 20’ extra en Z3 y cambio de desarrollo en la subida.',
      avatarInitials: 'S',
    },
  ];

  const weatherData = session?.weather || {
    tempC: 16.1,
    windKmh: 12,
    rpe: 7,
    feeling: 'Sensación buena',
    caloriesKcal: session?.metrics.caloriesKcal || 1840,
    equipment: 'Bici · Carretera',
  };

  const elevationGain = session?.elevation?.gainM || session?.metrics.elevationGainM || 552;
  const maxAlt = session?.elevation?.maxAltM || 128;

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailResumenTab">
      {/* Interactive Map Card */}
      <div className="relative h-[250px] w-full overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-xs">
        <svg className="h-full w-full" viewBox="0 0 900 250" fill="none" preserveAspectRatio="none">
          <path
            d="M0 160 C 200 170, 300 220, 380 250 L 0 250 Z"
            fill="var(--color-surface-muted)"
          />
          <text x="260" y="215" fill="var(--color-text-faint)" fontSize="10" fontWeight="bold">
            Circuito Principal
          </text>

          <ellipse
            cx="560"
            cy="80"
            rx="90"
            ry="30"
            fill="var(--color-surface-muted)"
            opacity="0.8"
          />
          <ellipse
            cx="620"
            cy="140"
            rx="40"
            ry="20"
            fill="var(--color-surface-muted)"
            opacity="0.8"
          />

          <line
            x1="280"
            y1="120"
            x2="680"
            y2="120"
            stroke="var(--color-border-soft)"
            strokeWidth="2"
          />
          <line
            x1="480"
            y1="40"
            x2="520"
            y2="220"
            stroke="var(--color-border-soft)"
            strokeWidth="2"
          />
          <line
            x1="580"
            y1="40"
            x2="640"
            y2="200"
            stroke="var(--color-border-soft)"
            strokeWidth="2"
          />

          <circle cx="342" cy="120" r="2.5" fill="var(--color-text-muted)" />
          <text x="348" y="123" fill="var(--color-text-muted)" fontSize="10" fontWeight="bold">
            Tramo A
          </text>

          <circle cx="454" cy="110" r="2.5" fill="var(--color-text-muted)" />
          <text x="460" y="110" fill="var(--color-text-muted)" fontSize="10" fontWeight="bold">
            Tramo B
          </text>

          <circle cx="528" cy="66" r="2.5" fill="var(--color-text-muted)" />
          <text x="534" y="68" fill="var(--color-text-muted)" fontSize="10" fontWeight="bold">
            Meta / Punto Alto
          </text>

          <path
            d="M 365 162 L 400 135 L 480 115 L 575 70 L 635 70 L 500 155 L 378 168 Z"
            stroke={sportColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <circle cx="365" cy="162" r="5" fill="var(--color-text-strong)" />
          <circle cx="378" cy="168" r="4" style={{ fill: sportColor }} />

          <g transform="translate(476, 110)">
            <circle
              cx="0"
              cy="0"
              r="9"
              fill="var(--color-surface)"
              stroke="var(--color-text-strong)"
              strokeWidth="1.5"
            />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              fill="var(--color-text-strong)"
              fontSize="8"
              fontWeight="900"
            >
              20
            </text>
          </g>

          <g transform="translate(635, 87)">
            <circle
              cx="0"
              cy="0"
              r="9"
              fill="var(--color-surface)"
              stroke="var(--color-text-strong)"
              strokeWidth="1.5"
            />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              fill="var(--color-text-strong)"
              fontSize="8"
              fontWeight="900"
            >
              40
            </text>
          </g>

          <g transform="translate(498, 150)">
            <circle
              cx="0"
              cy="0"
              r="9"
              fill="var(--color-surface)"
              stroke="var(--color-text-strong)"
              strokeWidth="1.5"
            />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              fill="var(--color-text-strong)"
              fontSize="8"
              fontWeight="900"
            >
              55
            </text>
          </g>
        </svg>

        <div className="absolute bottom-3 right-4 flex items-center gap-1.5 text-3xs font-bold text-[color:var(--color-text-muted)]">
          <div className="h-0.5 w-6 bg-[color:var(--color-text-muted)]" />
          <span>5 km</span>
        </div>
      </div>

      {/* Elevation Profile */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
        <div className="flex items-center justify-between text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider">
          <span>PERFIL DE ELEVACIÓN</span>
          <span>
            DESNIVEL {elevationGain} m · ALT. MÁX {maxAlt} m
          </span>
        </div>

        <div className="relative h-28 w-full pt-2">
          <svg
            className="h-full w-full"
            viewBox="0 0 800 90"
            fill="none"
            preserveAspectRatio="none"
          >
            <line
              x1="0"
              y1="10"
              x2="800"
              y2="10"
              stroke="var(--color-border-soft)"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="45"
              x2="800"
              y2="45"
              stroke="var(--color-border-soft)"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="75"
              x2="800"
              y2="75"
              stroke="var(--color-border-soft)"
              strokeWidth="1"
            />

            <text x="10" y="14" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">
              {maxAlt} m
            </text>
            <text x="10" y="49" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">
              {Math.round(maxAlt / 2)} m
            </text>
            <text x="10" y="79" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">
              0 m
            </text>

            <path
              d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 T 270 45 T 320 18 T 370 50 T 420 58 T 470 20 T 520 50 T 570 70 T 630 18 T 670 45 T 720 70 T 760 75 L 760 75 L 30 75 Z"
              fill="var(--color-surface-muted)"
            />
            <path
              d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 T 270 45 T 320 18 T 370 50 T 420 58 T 470 20 T 520 50 T 570 70 T 630 18 T 670 45 T 720 70 T 760 75"
              stroke="var(--color-text-muted)"
              strokeWidth="1.5"
            />

            <line
              x1="477"
              y1="20"
              x2="477"
              y2="75"
              stroke="var(--color-border)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx="477"
              cy="20"
              r="3"
              style={{ fill: sportColor }}
              stroke="var(--color-surface)"
              strokeWidth="1.5"
            />
          </svg>

          <div className="absolute top-1 left-[58%] -translate-x-1/2 bg-[color:var(--color-surface)] px-2 py-0.5 rounded-full border border-[color:var(--color-border)] shadow-2xs text-3xs font-extrabold text-[color:var(--color-text-strong)]">
            punto de control · {Math.round(maxAlt * 0.75)} m
          </div>

          <div className="flex justify-between px-6 pt-1 text-3xs font-bold text-[color:var(--color-text-faint)]">
            <span>0</span>
            <span>10</span>
            <span>20</span>
            <span>30</span>
            <span>40</span>
            <span>50</span>
            <span>{session?.metrics.distanceKm || 60} km</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start">
        <div className="flex flex-col gap-4 w-full">
          <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
            <span className="text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider">
              DESCRIPCIÓN DE LA ACTIVIDAD
            </span>
            <p className="text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
              {session?.description ||
                'Salida larga aeróbica con cambios de ritmo. Control del ritmo y excelente gestión de esfuerzo en cada serie.'}
            </p>
            <div className="flex items-center gap-2 flex-wrap pt-1">
              {weatherData.tempC !== undefined && (
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                  {weatherData.tempC}°C
                </span>
              )}
              {weatherData.windKmh !== undefined && (
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                  Viento {weatherData.windKmh} km/h
                </span>
              )}
              {weatherData.rpe !== undefined && (
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                  RPE {weatherData.rpe}
                </span>
              )}
              {weatherData.feeling && (
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                  {weatherData.feeling}
                </span>
              )}
              {weatherData.caloriesKcal && (
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                  {weatherData.caloriesKcal} kcal
                </span>
              )}
              {weatherData.equipment && (
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                  {weatherData.equipment}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3.5 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
            <span className="text-3xs font-extrabold tracking-wider text-[color:var(--color-text-faint)] uppercase">
              NOTA DEL ENTRENADOR
            </span>

            {commentsData.map((comment: SessionCommentDto) => (
              <div
                key={comment.id}
                className={`flex flex-col ${comment.authorRole === 'athlete' ? 'items-end self-end max-w-[85%] mt-1' : 'items-start gap-2.5'}`}
              >
                {comment.authorRole === 'trainer' ? (
                  <div className="flex items-start gap-2.5 w-full">
                    <div className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface-inverse)] text-3xs font-black shrink-0">
                      {comment.avatarInitials}
                    </div>
                    <div className="flex flex-col gap-1 w-full">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                          {comment.authorName}
                        </span>
                        <span className="text-3xs font-medium text-[color:var(--color-text-faint)]">
                          {comment.timeAgo}
                        </span>
                      </div>
                      <div className="rounded-2xl rounded-tl-xs bg-[color:var(--color-surface-muted)] p-3 text-xs font-medium text-[color:var(--color-text-strong)] leading-normal">
                        {comment.text}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="text-3xs font-medium text-[color:var(--color-text-faint)] mb-1">
                      {comment.authorName} · {comment.timeAgo}
                    </span>
                    <div className="rounded-2xl rounded-tr-xs bg-[color:var(--color-accent)] p-3 text-xs font-bold text-[color:var(--color-text-strong)] leading-normal shadow-xs">
                      {comment.text}
                    </div>
                  </>
                )}
              </div>
            ))}

            <div className="mt-2 flex items-center justify-between gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1.5 pl-4">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Escribe un comentario…"
                className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
              />
              <Button
                eventId="planning.calendar.session_detail.add_comment"
                variant="primary"
                size="sm"
                className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] p-0 shadow-xs hover:opacity-90 transition shrink-0"
              >
                <Send size={13} className="ml-0.5" />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs overflow-hidden">
          <div className="grid grid-cols-[90px_1fr_1fr_1fr_1fr_1.8fr] gap-2 pb-3 text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)] border-b border-[color:var(--color-border-soft)]">
            <span>VUELTA</span>
            <span>TIEMPO</span>
            <span>DISTANCIA</span>
            <span>VEL. MEDIA</span>
            <span>POTENCIA</span>
            <span>ZONAS · Z1–Z5</span>
          </div>

          {lapsData.map((row: SessionLapDto) => (
            <div
              key={row.lapNumber}
              className="grid grid-cols-[90px_1fr_1fr_1fr_1fr_1.8fr] gap-2 items-center py-3.5 border-b last:border-b-0 border-[color:var(--color-border-soft)]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-[color:var(--color-text-strong)] text-[color:var(--color-surface-inverse)] font-black text-xs shrink-0 shadow-2xs">
                  {row.lapNumber}
                </span>
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                  {row.name}
                </span>
              </div>

              <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                {row.durationFormatted}
              </span>
              <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                {row.distanceKm} km
              </span>

              <div className="flex items-baseline gap-1">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                  {row.avgSpeedKmh}
                </span>
                <span className="text-3xs font-medium text-[color:var(--color-text-faint)]">
                  km/h
                </span>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                  {row.avgPowerWatts}
                </span>
                <span className="text-3xs font-medium text-[color:var(--color-text-faint)]">W</span>
              </div>

              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[color:var(--color-surface-muted)] shadow-2xs">
                <div
                  style={{
                    width: `${row.zoneDistribution[0] || 15}%`,
                    backgroundColor: 'var(--color-zone-1)',
                  }}
                  className="h-full"
                />
                <div
                  style={{
                    width: `${row.zoneDistribution[1] || 45}%`,
                    backgroundColor: 'var(--color-zone-2)',
                  }}
                  className="h-full"
                />
                <div
                  style={{
                    width: `${row.zoneDistribution[2] || 25}%`,
                    backgroundColor: 'var(--color-zone-3)',
                  }}
                  className="h-full"
                />
                <div
                  style={{
                    width: `${row.zoneDistribution[3] || 10}%`,
                    backgroundColor: 'var(--color-zone-4)',
                  }}
                  className="h-full"
                />
                <div
                  style={{
                    width: `${row.zoneDistribution[4] || 5}%`,
                    backgroundColor: 'var(--color-zone-5)',
                  }}
                  className="h-full"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
