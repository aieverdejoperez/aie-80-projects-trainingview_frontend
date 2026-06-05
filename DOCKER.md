# Docker

Estas dos apps se empaquetan como imágenes separadas:

- `apps/app` en el puerto `3100`
- `apps/back-office` en el puerto `3200`

## Compose

Para levantar ambas a la vez:

```bash
docker compose up --build
```

El archivo [docker-compose.yml](./docker-compose.yml) está alineado con el `docker-compose.yml` del backend: las APIs locales viven en `8080` (`AppApi`) y `8081` (`BackofficeApi`) en el host, y el navegador del host las consume vía `localhost`.

`host.docker.internal` queda reservado para tráfico interno del contenedor si alguna ruta server-side lo necesitase en el futuro.

Para no chocar con [`frontend/.env`](./.env), el compose usa variables propias con prefijo `DOCKER_` si quieres sobreescribir algo. Por defecto ya apunta a las APIs Docker del backend.

Si quieres sobrescribir los valores sin editar el archivo, exporta las variables antes de arrancar o usa un `.env` local para Compose.

## Build

Desde `frontend/`:

```bash
docker build \
  -f apps/app/Dockerfile \
  --build-arg NEXT_PUBLIC_MOCK_API=false \
  --build-arg NEXT_PUBLIC_MOCK_AUTH_DEFAULT=false \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.trainingview.es/api/v1 \
  --build-arg NEXT_PUBLIC_BACKOFFICE_API_BASE_URL=https://backoffice.trainingview.es/api/v1 \
  --build-arg NEXT_PUBLIC_DEFAULT_LOCALE=es \
  --build-arg NEXT_PUBLIC_API_TRANSPORT=direct \
  -t trainingview-app .
```

```bash
docker build \
  -f apps/back-office/Dockerfile \
  --build-arg NEXT_PUBLIC_MOCK_API=false \
  --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:5274/api/v1 \
  -t trainingview-backoffice .
```

## Run

```bash
docker run --rm -p 3100:3100 trainingview-app
docker run --rm -p 3200:3200 trainingview-backoffice
```

## Notas

- `apps/app` valida el entorno en arranque y no acepta `NEXT_PUBLIC_MOCK_API=true` en `production`.
- Las variables `NEXT_PUBLIC_*` se inyectan en el bundle del cliente en el build, por eso deben pasar como `--build-arg`.
- Si quieres conectar contra backend real sin Docker para las APIs, usa `docker build`/`docker run` con `--build-arg` o exporta variables `DOCKER_*` antes de `docker compose up`.
- Si levantáis el backend en Docker, no cambies nada: el compose ya apunta a `http://localhost:8080` y `http://localhost:8081` para el navegador del host.
