'use client';

import { Button } from '@/shared/ui';
import {
  CheckCircle2,
  Circle,
  Compass,
  Droplet,
  Flag,
  Flame,
  Gauge,
  Minus,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Wrench,
  Zap,
} from 'lucide-react';
import { useState } from 'react';

export function SessionDetailMaterialTab() {
  const [items, setItems] = useState([
    {
      id: '1',
      cat: 'nutricion',
      name: 'Bidón 750 ml · agua',
      sub: 'hidratación base',
      qty: '×1',
      siku: false,
      checked: true,
      icon: Droplet,
    },
    {
      id: '2',
      cat: 'nutricion',
      name: 'Bidón 750 ml · electrolitos',
      sub: 'sales para 2:40 de salida',
      qty: '×1',
      siku: false,
      checked: true,
      icon: Droplet,
    },
    {
      id: '3',
      cat: 'nutricion',
      name: 'Gel energético · 40 g CH',
      sub: '1 cada 45 min',
      qty: '×3',
      siku: true,
      checked: true,
      icon: Zap,
    },
    {
      id: '4',
      cat: 'nutricion',
      name: 'Barrita energética',
      sub: 'en la primera mitad',
      qty: '×2',
      siku: false,
      checked: true,
      icon: Flame,
    },

    {
      id: '5',
      cat: 'mecanica',
      name: 'Cámara de recambio 700×28',
      sub: 'obligatorio en salidas de más de 2 h',
      qty: '×2',
      siku: false,
      checked: true,
      icon: Compass,
    },
    {
      id: '6',
      cat: 'mecanica',
      name: 'Inflador CO₂ + bomba mini',
      sub: 'salida grupal',
      qty: '×1',
      siku: false,
      checked: true,
      icon: Gauge,
    },
    {
      id: '7',
      cat: 'mecanica',
      name: 'Multiherramienta',
      sub: 'con tronchacadenas',
      qty: '×1',
      siku: true,
      checked: true,
      icon: Wrench,
    },
    {
      id: '8',
      cat: 'mecanica',
      name: 'Desmontables',
      sub: '',
      qty: '×2',
      siku: false,
      checked: false,
      icon: Minus,
    },

    {
      id: '9',
      cat: 'condiciones',
      name: 'Cortavientos plegable',
      sub: 'viento NE 14 km/h de cara a la vuelta',
      qty: '×1',
      siku: true,
      checked: false,
      icon: Flag,
    },
    {
      id: '10',
      cat: 'condiciones',
      name: 'Gafas + crema solar',
      sub: 'despejado · 16,1 °C',
      qty: '×1',
      siku: false,
      checked: true,
      icon: Sun,
    },
  ]);

  const toggleCheck = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
    );
  };

  const markAllReady = () => {
    setItems((prev) => prev.map((item) => ({ ...item, checked: true })));
  };

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start"
      data-component-id="CMP-SessionDetailMaterialTab"
    >
      {/* Material List Left Column */}
      <div className="flex flex-col gap-6">
        {/* Section 1: Nutrición e Hidratación */}
        <div className="flex flex-col gap-3.5 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Droplet size={16} className="text-[color:var(--color-text-faint)]" />
            <span className="text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider">
              NUTRICIÓN E HIDRATACIÓN
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {items
              .filter((i) => i.cat === 'nutricion')
              .map((item) => {
                const ItemIcon = item.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleCheck(item.id)}
                    className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] shrink-0">
                        <ItemIcon size={16} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-[color:var(--color-text-strong)] group-hover:underline transition">
                          {item.name}
                        </span>
                        {item.sub && (
                          <span className="text-xs font-semibold text-[color:var(--color-text-faint)]">
                            {item.sub}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                        {item.qty}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          item.siku
                            ? 'bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)]'
                            : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] border border-[color:var(--color-border-soft)]'
                        }`}
                      >
                        {item.siku ? 'SIKU' : 'sesión'}
                      </span>
                      {item.checked ? (
                        <CheckCircle2
                          size={18}
                          className="text-[color:var(--color-text-strong)] dark:text-white shrink-0"
                        />
                      ) : (
                        <Circle size={18} className="text-slate-300 shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Section 2: Mecánica y Recambios */}
        <div className="flex flex-col gap-3.5 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Settings size={16} className="text-[color:var(--color-text-faint)]" />
            <span className="text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider">
              MECÁNICA Y RECAMBIOS
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {items
              .filter((i) => i.cat === 'mecanica')
              .map((item) => {
                const ItemIcon = item.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleCheck(item.id)}
                    className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] shrink-0">
                        <ItemIcon size={16} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-[color:var(--color-text-strong)] group-hover:underline transition">
                          {item.name}
                        </span>
                        {item.sub && (
                          <span className="text-xs font-semibold text-[color:var(--color-text-faint)]">
                            {item.sub}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                        {item.qty}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          item.siku
                            ? 'bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)]'
                            : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] border border-[color:var(--color-border-soft)]'
                        }`}
                      >
                        {item.siku ? 'SIKU' : 'sesión'}
                      </span>
                      {item.checked ? (
                        <CheckCircle2
                          size={18}
                          className="text-[color:var(--color-text-strong)] dark:text-white shrink-0"
                        />
                      ) : (
                        <Circle size={18} className="text-slate-300 shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Section 3: Por las Condiciones de Hoy (Flag Icon) */}
        <div className="flex flex-col gap-3.5 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Flag size={16} className="text-[color:var(--color-text-faint)]" />
            <span className="text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider">
              POR LAS CONDICIONES DE HOY
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {items
              .filter((i) => i.cat === 'condiciones')
              .map((item) => {
                const ItemIcon = item.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleCheck(item.id)}
                    className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] shrink-0">
                        <ItemIcon size={16} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-[color:var(--color-text-strong)] group-hover:underline transition">
                          {item.name}
                        </span>
                        {item.sub && (
                          <span className="text-xs font-semibold text-[color:var(--color-text-faint)]">
                            {item.sub}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                        {item.qty}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          item.siku
                            ? 'bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)]'
                            : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] border border-[color:var(--color-border-soft)]'
                        }`}
                      >
                        {item.siku ? 'SIKU' : 'sesión'}
                      </span>
                      {item.checked ? (
                        <CheckCircle2
                          size={18}
                          className="text-[color:var(--color-text-strong)] dark:text-white shrink-0"
                        />
                      ) : (
                        <Circle size={18} className="text-slate-300 shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Material Right Column (Indicación + Cálculo Siku + Actions) */}
      <div className="flex flex-col gap-4">
        {/* Indicación de la sesión */}
        <div className="rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs flex flex-col gap-3">
          <span className="text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider">
            INDICACIÓN DE LA SESIÓN
          </span>
          <div className="flex items-center gap-2">
            <div className="flex size-6 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface-inverse)] text-xs font-bold shrink-0">
              S
            </div>
            <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
              Sergi · en la sesión Tempo 3x15
            </span>
          </div>
          <div className="rounded-2xl bg-[color:var(--color-surface-muted)] p-4 text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
            "Llevad dos bidones y el cortavientos: a la vuelta hay viento de cara y en Binissalem
            refresca."
          </div>
        </div>

        {/* Cálculo de Siku */}
        <div className="rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs flex flex-col gap-3">
          <span className="text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider">
            CÁLCULO DE SIKU
          </span>
          <div className="flex items-start gap-3">
            <div className="flex size-7 items-center justify-center rounded-xl bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shrink-0 mt-0.5 shadow-2xs">
              <Sparkles size={14} className="text-[color:var(--color-text-strong)]" />
            </div>
            <p className="text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
              2:40 a 167 W ≈ 1.790 kcal. Objetivo 60 g de carbohidratos/hora → 3 geles + 2 barritas
              + electrolitos lo cubren.
            </p>
          </div>
        </div>

        {/* Big Action Buttons */}
        <Button
          eventId="planning.calendar.session_detail.complete"
          variant="primary"
          size="md"
          onClick={markAllReady}
          className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black text-xs border-0 shadow-xs flex items-center justify-center gap-2 py-3"
        >
          <CheckCircle2 size={16} className="text-[color:var(--color-text-strong)]" /> Marcar todo
          preparado
        </Button>

        <Button
          eventId="planning.calendar.session_detail.complete"
          variant="ghost"
          size="md"
          className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] font-extrabold text-xs shadow-xs hover:bg-[color:var(--color-surface-muted)] flex items-center justify-center gap-2 py-3"
        >
          <Plus size={16} /> Añadir material extra
        </Button>
      </div>
    </div>
  );
}
