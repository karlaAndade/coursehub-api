# Semana 15: evidencia de prueba de carga local

## Alcance

- **Fecha:** 2026-11-30
- **Entorno autorizado:** API CourseHub en `localhost:3000`, iniciada con `npm run start:dev`, conectada a PostgreSQL local.
- **Solicitud:** `GET /api/v1/courses?page=1&limit=1`
- **Hipótesis:** en una carga local baja y espaciada, la ruta responderá `200` a todas las solicitudes y no superará el rate limit global.
- **Carga:** 12 solicitudes secuenciales, una cada 4 segundos; concurrencia `1`; solo lectura.
- **Duración aproximada:** 45 segundos (11 pausas de 4 segundos más el tiempo de respuesta).
- **Datos y secretos:** no se enviaron credenciales, tokens ni escrituras; no se guardaron respuestas.
- **Contenedor:** no probado en este equipo: Docker Engine/CLI no está instalado.

## Resultado medido

| Métrica | Resultado |
|---|---:|
| Solicitudes | 12 |
| Respuestas `200` | 12 |
| Otros estados / errores de red | 0 |
| Latencia mínima | 14.33 ms |
| Latencia mediana | 19.87 ms |
| Latencia p95 | 457.68 ms |
| Latencia máxima | 457.68 ms |

## Observaciones y límites

La hipótesis se cumplió: las 12 solicitudes respondieron `200` y ninguna superó el rate limit. La primera solicitud fue la más lenta (457.68 ms); las 11 restantes estuvieron entre 14.33 y 50.26 ms. Con solo 12 muestras, el p95 corresponde a la muestra más alta y no es una estimación estable. La ejecución confirma que la ruta respondió correctamente bajo una carga pequeña, secuencial y espaciada; no mide concurrencia, capacidad máxima, comportamiento de un contenedor ni rendimiento de producción. Repetir con más muestras solo en un entorno autorizado y con un límite de solicitudes acordado.

## Reproducir

Desde PowerShell, con la API disponible localmente:

```powershell
$env:BASE_URL = 'http://localhost:3000/api/v1'
npm run test:load
```

El script limita `REQUESTS` a 15 para mantenerse bajo el rate limit global. Se puede guardar el JSON que imprime la terminal como evidencia, evitando incluir datos sensibles.
