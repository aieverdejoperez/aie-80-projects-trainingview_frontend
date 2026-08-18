# Modelo de Sesiones, Planificación y Programación — TrainingView

**Estado:** APROBADO · **Fecha:** 2026-08-15 · **Dominio:** Frontend & Backend Training Domain  
**Propósito:** Definir con rigor técnico la nomenclatura, jerarquía deportiva, ciclo de vida de sesiones y la integración operativa entre Calendario, Biblioteca, Editor de Sesiones y Asistente SIKU.

---

## 1. Nomenclatura Canónica del Dominio Deportivo

Para garantizar que el equipo hable con propiedad científica y técnica, se fijan los siguientes términos canónicos:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          ECOSISTEMA DE ENTRENAMIENTO                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  1. BIBLIOTECA (Plantilla de Sesión)                                        │
│     • Transversal, atemporal, sin fecha fija.                              │
│     • Repositorio de sesiones reutilizables ("Rodaje 60' Z2", "4x1000m").   │
│                                                                             │
│  2. PLANIFICACIÓN (Nivel Estratégico - Largo/Medio Plazo)                   │
│     • Temporada -> Macrociclos -> Mesociclos -> Microciclos.               │
│     • Distribución de volumen, fases (Base, Pico, Taper) y Target TSS.      │
│                                                                             │
│  3. PROGRAMACIÓN (Nivel Táctico / Operativo - Día a Día)                    │
│     • Sesión con fecha (YYYY-MM-DD), hora (HH:MM) y bloques técnicos.       │
│     • El compromiso de acción en la agenda del atleta.                      │
│     • Sincronizable con dispositivos (Garmin, Wahoo, Apple Watch).          │
│                                                                             │
│  4. TERMINADA / REAL (Nivel Empírico / Telemetría)                          │
│     • Datos reales de telemetría (archivo FIT/GPX) o confirmación manual.   │
│     • Análisis de cumplimiento (Compliance), RPE y fatiga generada.         │
│                                                                             │
│  5. EVENTO / HITO (Objetivo o Marcador)                                     │
│     • Competición, test de rendimiento, reconocimiento médico, viaje.       │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

> **Regla de Nomenclatura:** Se descarta el término *"Borrador / Draft"*. Se utiliza **"Plantilla de Biblioteca"** para sesiones base atemporales, y **"Sesión Programada"** para cualquier sesión asignada al calendario.

---

## 2. Mapa Completo de Vistas para Deportistas

La plataforma web (`frontend/apps/web`) articula la experiencia del deportista en los siguientes módulos:

### 2.1. Panel Principal
* **Inicio (`/home`):** Dashboard con la sesión del día ("Iniciar entrenamiento"), KPIs semanales de volumen/carga, estado de la temporada y el banner de recomendaciones inteligentes de **SIKU**.

### 2.2. Ecosistema de Temporada (`/season/[slug]/*`)
* **Programación / Calendario (`/season/[slug]/programming`):** Agenda interactiva diaria, semanal y mensual. Muestra las sesiones programadas y terminadas con chips de color por disciplina.
* **Planificación (`/season/[slug]/plan`):** Visión macroscópica de la temporada. Roadmap de Macrociclos, Mesociclos (Base, Construcción, Competición) y Microciclos con balance de carga teórica.
* **Editor y Asistente SIKU (`/season/[slug]/sessions/editor` y `.../create/assistant`):** Herramienta para estructurar bloques de series, ritmos, vatios e intervalos, o generarlos mediante IA con SIKU.
* **Mis Equipos / Teams (`/season/[slug]/my-team`):** Gestión de clubes y grupetas en las que participa el atleta durante la temporada.
* **Mis Entrenadores / Personal (`/season/[slug]/my-coaches`):** Vínculos y permisos otorgados a entrenadores personales y profesionales de salud.
* **Rendimiento / Performance (`/season/[slug]/performance`):** Curvas de Fitness (CTL), Fatiga (ATL), Forma (TSB), zonas de frecuencia cardíaca/potencia, objetivos y marcas personales.
* **Privacidad (`/season/[slug]/privacy`):** Configuración de visibilidad de los diarios de entrenamiento.

### 2.3. Herramientas Transversales y Comunidad
* **Biblioteca (`/library`):** Repositorio centralizado de sesiones y plantillas reutilizables entre temporadas.
* **Mensajes (`/messages`):** Chat directo y grupal con entrenadores y equipos (filtros: Todos, Equipos, Atletas, Archivados).
* **Invitaciones (`/invitations`):** Bandeja de entrada para aceptar solicitudes de entrenadores, clubes o eventos.
* **Marketplace (`/marketplace/*`):** Directorio para descubrir entrenadores, centros deportivos y actividades.
* **Train-Link (`/train-link/*`):** Gestión formal de propuestas, contratos, cuotas de pago y valoraciones con entrenadores.
* **Social Training & Feed (`/social-training/*` y `/feed`):** Comunidad deportiva, retos, rutas y gamificación.
* **Monitorización en Vivo (`/monitoring/*`):** Telemetría en tiempo real, conexión de sensores Bluetooth/ANT+ y streaming.
* **Ajustes y Cuenta (`/settings/*`):** Perfil, seguridad (2FA), integraciones (Garmin/Strava/Polar), preferencias y suscripción.
* **Perfil Público (`/u/[handle]`):** Tarjeta pública deportiva del usuario.

---

## 3. El Ciclo de Vida de una Sesión

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Biblioteca: Guardada en /library
    [*] --> Programada: Creada con fecha en Calendario
    Biblioteca --> Programada: Aplicar / Arrastrar a fecha
    Programada --> En_Progreso: Iniciada en app / sensor
    Programada --> Terminada: Archivo FIT subido o confirmación manual
    Programada --> No_Realizada: Fecha vencida sin actividad
    En_Progreso --> Terminada: Finalizar grabación
```

1. **Biblioteca / Plantilla (`Library / Template`):**
   * Existe en `/library`. No tiene día de ejecución asignado.
   * Sirve para que el entrenador o deportista arrastre o aplique la sesión a cualquier semana del calendario.

2. **Programada (`Scheduled`):**
   * Existe en el Calendario (`/programming`) con fecha (`YYYY-MM-DD`), hora y prescripción técnica.
   * Puede crearse:
     * A partir de una plantilla de la **Biblioteca**.
     * Como concreción de un microciclo desde **Planificación**.
     * **Directamente en el Calendario** mediante "+ Nueva sesión" o el asistente SIKU.
   * Sincronizable con dispositivos (Garmin, Wahoo, etc.).

3. **Terminada / Realizada (`Completed`):**
   * Contiene los datos empíricos reales (FIT/GPX, potencia, pulso, RPE, sensaciones).
   * Genera el análisis comparativo: *Prescrito vs. Realizado*.

4. **No Realizada / Omitida (`Skipped`):**
   * Sesión programada cuya fecha pasó sin registro de actividad. Informa a SIKU para replanificar la carga restante del microciclo.

---

## 4. Principio de Flexibilidad: Planificación vs. Programación Directa

Para balancear la disciplina del alto rendimiento con la agilidad del día a día:

1. **No hay obligatoriedad de Planificación previa para Programar:** Un deportista o entrenador puede añadir sesiones directamente al calendario semanal sin haber creado previamente un árbol de macrociclos.
2. **Auto-adopción de Carga:** Si existe una planificación activa en esas fechas, cualquier sesión programada en el calendario se incorpora automáticamente a la carga y al target TSS del microciclo correspondiente.
3. **Unificación Calendario + Editor + SIKU:** El Editor y el Asistente SIKU se integran como una capa de autoría contextual (panel lateral / drawer o modal) dentro del Calendario (`/programming`), evitando saltos innecesarios de pantalla.
