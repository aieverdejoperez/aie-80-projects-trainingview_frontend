# Siku – Motor AI de TrainingView (Node.js)

> **Idioma del repositorio.** Toda la documentación pública de este repo se mantiene en **español**. 

**Siku** es el **Motor de Inteligencia Artificial** del producto TrainingView. Construido en **Node.js (TypeScript) con Hono**, su propósito central es aislar, escalar y proveer toda la lógica de IA, algoritmos avanzados y procesamiento inteligente de datos para el resto de la plataforma.

## 🚀 Motor de Contingencia (Fallback)
Siku utiliza la API Vercel AI SDK para conectarse a una GPU remota (primaria).
Si la GPU principal cae (timeout o error 5xx), Siku **no interrumpe el servicio**. Automáticamente levanta una instancia local en el servidor utilizando **`node-llama-cpp`**, que permite procesar el modelo de contingencia directamente en la CPU o la GPU integrada del servidor.

## ⚙️ Desarrollo

Para levantar el servicio de forma local:

```bash
npm install
npm run dev
```

El servidor escuchará en `http://localhost:3005`.

## 📖 Especificaciones y OpenSpecs

Siku expone su API bajo las siguientes rutas (ver OpenSpec original para el detalle JSON):

- `GET /api/siku/daily`
- `GET /api/siku/memory`
- `DELETE /api/siku/memory`
- `POST /api/siku/stream`
- `POST /api/siku/feedback`
