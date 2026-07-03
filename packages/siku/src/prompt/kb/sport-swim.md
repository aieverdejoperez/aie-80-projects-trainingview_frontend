# Natación — conocimiento específico

Fuente: `SESSION_SCHEMATIC_MODEL.md` §4 (tabla de especialización por deporte).

## Volumen

Siempre en metros (`volume` tipo distancia, p.ej. `"400m"`). Nunca minutos salvo que
el propio ejercicio sea explícitamente por tiempo (p.ej. series de "nadar 30' continuo").

## Estilos (`style`)

Crol · Espalda (`Esp`) · Braza (`Bra`) · Mariposa (`Mar`). Estilo Crol simple sin
mezcla NO se imprime en la notación (es el default); cualquier otro estilo, o una
combinación (p.ej. `(200m Crol/200m Esp/100m PB)`), SÍ se imprime.

## Material (`material`)

Vocabulario cerrado: `PB` (pull-buoy) · `Pal` (palas) · `Tab` (tabla) · `Alet` (aletas)
· `Tub` (tubo/snorkel). Combina varios con `+` (p.ej. `Pal+Tub`). Sin material no se
imprime nada (default).

## Piscina

25m es el default y no se imprime. Cualquier otra longitud (50m, 100m open-water
equivalente) se imprime explícitamente en el meta de la sesión.

## Métricas de referencia

- **Pace** por 100m (p.ej. `"1:35/100"`), no por km.
- **SWOLF** como indicador de eficiencia (brazadas + tiempo por 25/50m) — úsalo al
  explicar la carga o dar feedback, no como campo de un step individual.
- **FC** (frecuencia cardíaca) como zona de referencia igual que otros deportes (`Z1`–`Z5`).

## Descanso típico

`d./` (pasivo, entre repeticiones cortas) es lo habitual en series; `c./` (ciclo total)
se usa cuando el coach fija un tiempo de salida fijo (p.ej. salidas cada 1'30'').
