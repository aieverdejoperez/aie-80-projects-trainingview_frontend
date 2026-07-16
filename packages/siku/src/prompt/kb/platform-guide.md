# Guía de la plataforma TrainingView (KB de platform.info)

<!--
  Fuente de verdad: apps/web/docs/functional/*.md (TV-549 — docs funcionales vivos).
  Este KB NO forma parte del system prompt base (no altera kb_version del pattern
  cache F3): lo sirve el tool `platform.info` bajo demanda, sección a sección.

  Formato CONTRACTUAL (lo parsea packages/siku/src/tools/platform-info.ts):
  cada sección empieza con `## <slug> — <Título>` donde <slug> ∈ PlatformTopic
  (tool-input.schema.ts). No cambiar un slug sin cambiar el enum en el mismo commit.

  Regla de contenido: solo funcionalidad DOCUMENTADA en docs/functional — nada
  inventado. Si un doc funcional cambia, actualizar aquí su sección.
-->

## inicio — Panel de inicio (Home)

El panel de inicio vive en **/home** y es la primera pantalla tras iniciar sesión (la landing pública es otra página). Resume el estado de entrenamiento del usuario:

- Saludo personalizado con el nombre del atleta.
- Fila de 4 tarjetas de métricas clave (valor + variación).
- Widget **Próxima sesión**: horario, duración/estructura, quién la asignó y estado (pendiente / completada / saltada / en curso).
- Widget **Coach**: avatar, estado online, tiempo de respuesta y botón para escribirle.
- **Actividad reciente** de los últimos 7 días.
- Widget **Grupo** (miembros activos, resumen) y **Retos activos** con barra de progreso.

Los widgets de próxima sesión, coach y grupo solo aparecen si hay datos.

## calendario — Calendario (planificación multi-semana)

El calendario vive en **/planning/calendar**. Da la visión multi-semana de la carga programada, agrupada por las tres áreas de vida del atleta: **deportiva, profesional y alimentación** (solo se muestran los bloques con eventos).

- **Multi-calendario**: el usuario puede tener varios calendarios (pestañas con punto de color; el calendario por defecto va marcado). El botón «+ Nuevo calendario» crea uno nuevo.
- **Nueva sesión**: el botón de crear navega a la ruta actual con `?new=1` (y fecha opcional).
- Cada **tarjeta de evento** muestra título, día y hora, subtítulo, duración y carga.
- **Panel de resumen** del rango visible: Volumen (nº de eventos), Tiempo total y Carga total, con desglose por bloque.
- El rango mostrado es fijo: semana actual −7 días … +28 días.

Aún sin UI: renombrar/borrar calendarios, drag & drop de sesiones, vistas día/mes/año/lista y el drawer de detalle.

## temporadas — Temporadas (periodización)

Modelo de dominio (vocabulario canónico: `handbook/specs/03-constraints/domain-vocabulary.md` §1.5/§1.7/§1.8): **Temporada → Planificación (N versiones, UNA activa) → Macrociclo → Mesociclo → Microciclo → Sesión** (la agrupación por día se calcula por fecha; el nodo Día no es dominio persistido). La Temporada es el contenedor ("qué y cuándo"): nombre, deporte, rango de fechas y **objetivos A/B/C** (evento+fecha+prioridad; la carrera A es el ancla desde la que se construye el plan hacia atrás). La Planificación es el árbol de periodización ("cómo"); el board vive bajo **/season/<slug-de-temporada>/plan** (URLs con el slug de la temporada activa; renombrarla no rompe las URLs).

- El **deporte de la temporada es informativo** (el enfoque: "temporada de ciclismo"): NUNCA limita las modalidades de sus sesiones o actividades. El cross-training y el re-plan post-lesión (p. ej. un ciclista que nada unas semanas) son normales, no inconsistencias; la modalidad concreta se define en cada sesión y la composición real se calcula de las sesiones. Si el usuario añade una modalidad ajena al deporte de la temporada, es válido — como mucho merece una confirmación amable, nunca un rechazo.
- **Selector de planificaciones**: cambiar la activa (una sola activa por temporada, compartida entre dispositivos), renombrar en línea y crear una versión nueva (re-plan o plan B; puede copiar el árbol de otra).
- Cabecera: **deporte** y **rango de fechas** (calendario en dos pasos).
- Cuatro paneles reordenables arrastrando: **Línea temporal** (roadmap Gantt de la jerarquía), **Gráfica Volumen/Tiempo**, **Editor de periodización** (edición por columnas) y **hoja Volumen/Tiempo** por microciclo (tiempo h:mm por zona editable en línea; totales y % derivados).
- Un macrociclo se orienta a **un** objetivo de temporada (referencia, no texto libre); sus objetivos propios y los del mesociclo son objetivos de entrenamiento en texto. El `target_tss` de un microciclo es carga estandarizada (TSS, adimensional) y se compara contra la carga estimada de sus sesiones por tiempo en zona: cada definición de zona del catálogo lleva un coeficiente de carga TSS/hora configurable (defaults del esquema estándar de 5 zonas: **Z1=30, Z2=55, Z3=70, Z4=95, Z5=120**; la carga crece ~cuadrática con la intensidad, nunca lineal con el índice de zona) y la carga estimada es la suma de (minutos en zona / 60 × coeficiente). Las subzonas heredan el coeficiente de su zona madre. Usa SIEMPRE los coeficientes del catálogo (o estos defaults si no los tienes a mano) al estimar o comentar carga; nunca inventes otros valores.
- **Selector de temporada** en la sub-navegación: cambia la temporada activa y mantiene la sub-página actual.
- Los cambios del árbol se guardan automáticamente **en este dispositivo** (persistencia local); Configurar / Compartir / Exportar están anunciados pero aún sin acción.

## sesiones — Editor de sesiones (SIKU)

El editor de sesiones vive en **/planning/sessions** (y `/planning/sessions/editor`); la gestión múltiple/biblioteca vive en `/planning/library`. Es un editor a dos columnas:

- **Panel de chat SIKU** (izquierda): asistente conversacional asociado a la sesión — puede generar una propuesta de sesión completa, refinarla y aplicarla al editor previa confirmación (modal de diff).
- **Panel de estructura** (derecha, tab «training»): edición por **bloques** (calentamiento / serie principal / bloque / vuelta a la calma / descanso / notas) con nodos de ejercicio jerárquicos (árbol V6, hasta 5 niveles: multiplicador, volumen, estilo, tipo, zona, material, descanso, ritmo).
- La sesión tiene cabecera (atleta, temporada, fecha, hora, deporte) y **estado** del ciclo de vida: borrador / planificada / completada / saltada.
- Tabs adicionales (**Activity Live**, biblioteca de **ejercicios**, **rutas** GPX, **informe** plan vs ejecución) son anuncios de próximas funciones, aún no operativas.

## zonas — Zonas de intensidad (Z1–Z5)

TrainingView trabaja con zonas de intensidad **Z1 a Z5** de forma transversal:

- En el **editor de sesiones**, cada nodo de ejercicio puede llevar zona (`Z1`…`Z5`, o rangos como `Z2-Z4`) y cada bloque una intensidad global.
- En **Temporadas**, la hoja Volumen/Tiempo reparte el tiempo de cada microciclo por zona, con columnas de suma por zona, porcentaje y total.
- El perfil deportivo del usuario guarda **zonas de entrenamiento por deporte** (configuradas en su perfil/onboarding); son la referencia que la planificación y SIKU usan al hablar de intensidades.

## ajustes — Ajustes de la cuenta

El hub de configuración vive en **/settings** (redirige a `/settings/profile`), con sidebar de siete secciones:

- **Perfil** (`/settings/profile`): datos personales, handle con chequeo de disponibilidad, bio, ciudad, país, idioma, avatar.
- **Seguridad** (`/settings/security`): cambio de contraseña (operativo); 2FA, sesiones activas y eventos de seguridad están previstos.
- **Notificaciones** (`/settings/notifications`): preferencias por canal (email/push…).
- **Privacidad** (`/settings/privacy`): visibilidad, exportación de datos (RGPD art. 20) y eliminación de cuenta (requiere contraseña + confirmación literal «ELIMINAR»).
- **Integraciones** (`/settings/integrations`): conectar/desconectar Garmin, Strava y Apple Health.
- **Suscripción** (`/settings/subscription`): plan, facturas, pausar/cancelar.
- **Preferencias** (`/settings/preferences`): idioma, unidades, tema y demás ajustes de la app.

## onboarding — Alta guiada (onboarding)

Tras el registro, el wizard de onboarding vive en **/onboarding** (entra por `/onboarding/welcome`) con 6 pasos:

1. **Bienvenida** — presentación y CTA.
2. **Perfil** (`/onboarding/profile`) — único paso **obligatorio**: nombre, apellidos, fecha de nacimiento (mínimo 14 años), género, país.
3. **Deportes** — hasta 8 deportes y el deporte principal.
4. **Nivel** — nivel por deporte (principiante/intermedio/avanzado/élite) y años de experiencia.
5. **Objetivos** — hasta 7 objetivos y un evento objetivo opcional (nombre, fecha, deporte, distancia).
6. **Preferencias** — paso final: frecuencia semanal, duración de sesión, disponibilidad, integraciones y tono de SIKU. Al completar redirige a `/home`.

Se puede **saltar el wizard entero** («Saltar por ahora») o pasos individuales (todos menos Perfil); es retomable desde Configuración. El borrador se conserva entre pestañas y recargas.
