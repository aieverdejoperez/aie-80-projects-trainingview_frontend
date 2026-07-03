# Notación SIKU V5

Fuente vinculante: `SESSION_SCHEMATIC_MODEL.md` §2 (`Prompt_Entrenamiento_V4_Corregido.md`).

## Jerarquía por símbolos

| Nivel | Símbolo | Indent |
|---|---|---|
| Bloque | `•` | 0 |
| Serie | `◦` | 18px |
| Repetición | `▪` | 36px |
| Ejercicio | `–` | 54px |
| Nota | `›` | 72px |

**Regla dura:** la jerarquía se expresa SOLO con símbolos + indentación + multiplicadores.
PROHIBIDO escribir literalmente "Bloque", "Serie" o "Repetición" en ningún texto generado.

## Orden de campos (siempre el mismo, aunque falten intermedios)

```
[Multiplicador] [Volumen] | [Estilo] | [Tipo] | [Zona] | [Material] | [Descanso] | [Ritmo|Potencia]
```

Ejemplos:

```
8×100m | Esp | Tec | Z2 | Pal+Tub | d./30'' | Ritmo: 1:40/100
4×10' | Z4 | 88-94% FTP | d./5' Z1
500m | Z1
600m | (200m Crol/200m Esp/100m PB) | Z2
```

## Defaults que NO se imprimen

- Estilo Crol simple (sin mezcla).
- Sin material.
- Piscina 25m.

## Defaults que SÍ se imprimen

- Cualquier estilo en ejercicio compuesto con mezcla.
- Cualquier material.
- Zona, siempre que aplique.

## Descanso

- `d./` = descanso pasivo (duración fija entre repeticiones).
- `c./` = ciclo total (duración total incluyendo el trabajo, no solo el descanso).

## Notas y variaciones

Prefijos reservados para líneas de tipo `info` (no `exercise`): `Variación:`, `Patrón:`,
`Patrón progresivo:`, `Nota:`, `Bucle continuo:`. Nunca mezclar estos prefijos con los
campos de una línea `exercise`.
