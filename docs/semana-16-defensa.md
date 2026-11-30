# Semana 16: cierre técnico y defensa

## Entrega verificable

- **Repositorio:** [CourseHub API](https://github.com/karlaAndade/coursehub-api), rama `main`.
- **Guía reproducible:** [`README.md`](../README.md); desarrollo local con Node.js/PostgreSQL o entorno de práctica con Docker Compose.
- **Contrato:** Swagger UI en `/api/v1/docs`, OpenAPI JSON en `/api/v1/docs-json`; versión URI `/api/v1`.
- **Colección de integración:** [`CourseHub API.postman_collection.json`](../postman/CourseHub%20API.postman_collection.json).
- **Calidad y automatización:** GitHub Actions ejecuta lint, build, pruebas unitarias, seguridad y e2e; `container-smoke` construye la imagen multietapa y verifica la API con PostgreSQL.
- **Carga autorizada:** [`semana-15-load-test.md`](./semana-15-load-test.md), 12 solicitudes secuenciales de solo lectura y sus límites.
- **Extensión elegida:** Socket.IO, evento `course.created`, con prueba de autorización y entrega en [`app.e2e-spec.ts`](../test/app.e2e-spec.ts).

La evidencia Docker es una construcción y prueba efímera en GitHub Actions; el equipo local no tenía habilitada la virtualización requerida por Docker Desktop. No se afirma que la API esté desplegada en producción ni que la prueba corta certifique capacidad de producción.

## Demostración técnica (3–5 minutos)

1. Abrir la ejecución exitosa de [GitHub Actions](https://github.com/karlaAndade/coursehub-api/actions) y señalar `validate` y `container-smoke`: imagen construida, PostgreSQL listo y endpoints públicos comprobados.
2. Abrir Swagger (`/api/v1/docs`) y mostrar la versión, un recurso, el esquema de entrada y respuestas de una operación protegida.
3. En Thunder Client o la colección, mostrar `GET /api/v1/courses` (`200`) y el rechazo esperado de `POST /api/v1/courses` (`403`) para el rol `student`. No mostrar ni compartir contraseñas o JWT.
4. Explicar el evento WebSocket: una creación REST autorizada emite `course.created` con `id`, `title` y `level`; la e2e verifica recepción y que un `student` no puede provocar una emisión.
5. Señalar la evidencia de carga y explicar por qué 12 solicitudes secuenciales son una observación local limitada, no un benchmark.

## Decisiones que defender

- **Módulos NestJS y persistencia PostgreSQL:** límites comprensibles para cursos, autenticación, estudiantes y matrículas sin agregar microservicios prematuros.
- **Versión URI `/api/v1`:** visible para consumidores y alineada con las rutas del contrato; los cambios incompatibles requieren una versión mayor nueva.
- **JWT y roles:** autenticación responde `401`; identidad autenticada sin permisos suficientes responde `403`. El propietario del curso se comprueba en el backend.
- **Imagen multietapa:** las dependencias de desarrollo se usan durante la compilación, no en la ejecución; el proceso final corre sin privilegios.
- **Configuración externa:** credenciales y clave JWT se inyectan desde el entorno; ejemplos locales son marcadores, no secretos. En producción `DATABASE_SYNCHRONIZE=false`.
- **WebSocket pequeño:** complementa REST para una notificación en tiempo real; es volátil y no pretende reemplazar una cola durable.
- **Carga conservadora:** una única ruta pública de lectura, concurrencia uno y un límite menor que el rate limit para evitar impacto.

## Retrospectiva

### Qué funcionó

- Contrato, colección, pruebas y CI permiten verificar las mismas rutas y respuestas.
- La prueba de autorización cubre tanto el rechazo del estudiante como el evento tras una creación permitida.
- El contenedor pudo verificarse en un runner remoto pese a las restricciones de virtualización del equipo local.

### Qué mejorar después

- Instalar Docker Desktop con apoyo de TI y repetir el Compose en el entorno local de práctica.
- Sustituir `synchronize` por migraciones revisadas y añadir una política explícita de retención/observabilidad antes de producción.
- Si las necesidades de tráfico lo justifican, evaluar un broker durable para eventos y diseñar carga concurrente en un entorno autorizado con umbrales acordados.

## Comandos útiles

```powershell
npm run lint
npm run build
npm test -- --runInBand
npm run test:security
npm run test:e2e
```

Para Docker local, se requiere Docker Engine y Compose v2: copia `.env.docker.example` a `.env.docker`, usa únicamente valores de práctica y ejecuta `npm run compose:up`. El archivo `.env.docker` está ignorado por Git.
