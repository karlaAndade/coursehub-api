# CourseHub API

API REST construida con NestJS, TypeORM y PostgreSQL para gestionar cursos, estudiantes y matrículas. Los tres módulos guardan sus datos en la misma base de datos, así que la información sigue disponible después de reiniciar la API.

    Course 1 ---- * Enrollment * ---- 1 Student

## Requisitos

- Node.js 20 o superior
- PostgreSQL 17 (también funciona con versiones recientes)
- Una base de datos creada con el mismo nombre que pongas en `DATABASE_NAME`

## Variables de entorno

Copia `.env.example` como `.env` y completa los valores reales. El archivo `.env` está ignorado por Git y no debe publicarse.

| Variable               | Descripción                                             | Ejemplo                                       |
| ---------------------- | ------------------------------------------------------- | --------------------------------------------- |
| `DATABASE_HOST`        | Servidor de PostgreSQL                                  | `localhost`                                   |
| `DATABASE_PORT`        | Puerto de PostgreSQL                                    | `5432`                                        |
| `DATABASE_NAME`        | Nombre de la base de datos                              | `coursehub`                                   |
| `DATABASE_USER`        | Usuario de PostgreSQL                                   | `postgres`                                    |
| `DATABASE_PASSWORD`    | Contraseña del usuario                                  | (tu contraseña)                               |
| `DATABASE_SYNCHRONIZE` | `true` crea y actualiza las tablas automáticamente      | `true`                                        |
| `JWT_SECRET`           | Secreto de firma JWT (mínimo 32 caracteres)             | (secreto local aleatorio)                     |
| `JWT_EXPIRES_IN`       | Vigencia del token                                      | `15m`                                         |
| `CORS_ORIGINS`         | Orígenes web permitidos, separados por coma y sin rutas | `http://localhost:3000,http://localhost:5173` |

`DATABASE_SYNCHRONIZE=true` se usa para desarrollo local. En pruebas e2e solo se permite con `NODE_ENV=test` y un `DATABASE_NAME` terminado en `_test`; producción nunca sincroniza automáticamente y debe gestionar el esquema con migraciones.

## Instalación y ejecución

    npm install
    npm run start:dev

La API queda disponible bajo `http://localhost:3000/api/v1`. La versión pública vigente es `1.0.0`; Swagger UI está en `http://localhost:3000/api/v1/docs` y el documento OpenAPI JSON en `http://localhost:3000/api/v1/docs-json`. Los ejemplos de rutas de las tablas siguientes son relativos al prefijo `/api/v1`.

## Entrega reproducible en Docker

Se requiere Docker Engine y Docker Compose v2. La imagen usa dos etapas: compila TypeScript en `node:24-alpine`, elimina dependencias de desarrollo y ejecuta `dist` como el usuario sin privilegios `node`. `.dockerignore` excluye `.env`, dependencias, salida de compilación y archivos locales.

Para una práctica local con una base PostgreSQL aislada:

1. Copia `.env.docker.example` a `.env.docker` y reemplaza los valores de práctica por secretos locales no reutilizados. No compartas ni subas `.env.docker`.
2. Construye y arranca API y PostgreSQL:

       npm run compose:up

   Equivale a `docker compose --env-file .env.docker up --build`. Compose espera a que PostgreSQL esté saludable y comprueba la API en `/api/v1/welcome`.

3. Comprueba `http://localhost:3000/api/v1/docs` y ejecuta el flujo principal documentado arriba.
4. Detén los contenedores sin borrar la base persistente:

       npm run compose:down

La configuración de ejemplo usa `NODE_ENV=development` y `DATABASE_SYNCHRONIZE=true` únicamente para crear el esquema de práctica. No es una configuración de despliegue público. Para un entorno real, la plataforma debe inyectar `DATABASE_PASSWORD` y `JWT_SECRET` desde su gestor de secretos; establece `NODE_ENV=production` y `DATABASE_SYNCHRONIZE=false`, termina TLS en una plataforma confiable y aplica migraciones revisadas antes de iniciar la API. No incluyas secretos en la imagen, el repositorio ni los logs.

El workflow de GitHub Actions incluye `container-smoke`: en un runner temporal con Docker construye la imagen, levanta PostgreSQL y la API usando únicamente valores desechables generados por el workflow, y verifica salud, OpenAPI y el listado de cursos. No publica la imagen. Si el equipo local no tiene los requisitos de virtualización para Docker Desktop, se puede revisar el resultado de este job en la pestaña **Actions** del repositorio después de subir el cambio.

## Extensión mínima: WebSocket

La única extensión de esta entrega es Socket.IO en el namespace `/events`. La conexión escucha únicamente datos públicos (`id`, `title` y `level`); no recibe correo, rol, propietario ni token y no requiere autenticación. La creación que produce la notificación sí está protegida por REST: `POST /api/v1/courses` requiere JWT válido y rol `teacher` o `admin`, y solo tras crear correctamente emite `course.created`. El namespace permite conexiones de navegador solo desde `CORS_ORIGINS` (CORS no sustituye autenticación ni es control de acceso para clientes no navegador). Esta extensión es una notificación en memoria; no es una cola durable y los clientes desconectados no reciben eventos anteriores.

La prueba e2e abre una conexión WebSocket real, crea un curso con el usuario docente de prueba y comprueba el evento recibido. Ejecútala con `npm run test:e2e`. Un cliente Socket.IO compatible puede escuchar el evento así:

    import { io } from 'socket.io-client';
    const socket = io('http://localhost:3000/events');
    socket.on('course.created', (course) => console.log(course));

Para la demostración, inicia ese cliente y crea un curso autorizado en Swagger o Thunder Client; debe llegar el objeto con los tres campos públicos.

## Prueba de carga local

`npm run test:load` realiza 12 solicitudes de solo lectura a `GET /api/v1/courses?page=1&limit=1`, separadas por cuatro segundos. El máximo configurable es 15 solicitudes, por debajo del límite global de 20 por minuto. No crea ni modifica datos. Se ejecuta únicamente contra una API local o un entorno de práctica para el que tengas autorización:

    $env:BASE_URL = 'http://localhost:3000/api/v1'
    npm run test:load

El comando imprime códigos HTTP y latencias mínima, mediana, p95 y máxima en JSON; cualquier respuesta diferente de `200` falla la ejecución. Esta prueba corta es una comprobación básica, no un benchmark de capacidad ni una proyección de producción. Registra en [`docs/semana-15-load-test.md`](./docs/semana-15-load-test.md) fecha, entorno, resultado y observaciones de la ejecución local.

### Política de versionado

- La versión mayor se identifica en la ruta: `/api/v1`. Los cambios incompatibles —por ejemplo, eliminar o renombrar rutas/campos, cambiar tipos o alterar el significado de una operación— requieren una nueva versión mayor (`/api/v2`); no se cambian silenciosamente dentro de `/api/v1`.
- La versión publicada del contrato OpenAPI usa `MAJOR.MINOR.PATCH` (`1.0.0` actualmente). Cambios compatibles y aditivos incrementan `MINOR`; correcciones del contrato que no alteran el comportamiento incrementan `PATCH`. La versión menor/parche no cambia el prefijo de rutas.
- Los consumidores deben fijar la versión mayor que usan y revisar el documento OpenAPI publicado antes de actualizar su integración. Esta política no implica soporte indefinido de una versión ni garantiza compatibilidad con cambios que no estén descritos en el contrato.
- Antes de retirar una versión o una operación se publicará el aviso de deprecación y la fecha prevista de retirada en la documentación de esa versión. La duración del periodo de transición se anunciará en ese aviso; no se asume un plazo que todavía no haya sido publicado.

La colección Postman importable está en [`postman/CourseHub API.postman_collection.json`](./postman/CourseHub%20API.postman_collection.json). Define `baseUrl` y completa `email` y `password` en un entorno local no exportado; crea también `accessToken` como variable secreta de entorno, donde se guardará el JWT al iniciar sesión. Ejecuta las solicitudes en orden: registrar cuenta, iniciar sesión, leer cursos, consultar `/auth/me` y crear un curso para comprobar el `403` esperado de una cuenta `student`. La documentación Swagger agrupa el contrato por Autenticación, Cursos, Estudiantes y Matrículas; `GET /auth/me` muestra Bearer JWT y su respuesta `401`, mientras las operaciones de cursos con roles describen `401` y `403`.

| Paso de la demostración          | Solicitud de la colección                   | Contrato en Swagger                                                              |
| -------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------- |
| Registrar o iniciar sesión       | `1. Registrar cuenta` o `2. Iniciar sesión` | **Autenticación** → `POST /api/v1/auth/register` o `POST /api/v1/auth/login`     |
| Leer un recurso                  | `3. Leer cursos`                            | **Cursos** → `GET /api/v1/courses`                                               |
| Ejecutar una operación protegida | `4. Verificar identidad`                    | **Autenticación** → `GET /api/v1/auth/me`, Bearer JWT y `401`                    |
| Verificar autorización por rol   | `5. Verificar autorización de escritura`    | **Cursos** → `POST /api/v1/courses`, Bearer JWT y respuesta `403` para `student` |

Con `DATABASE_SYNCHRONIZE=true`, las tablas `courses`, `students` y `enrollments` se crean solas al arrancar.

## Endpoints

### Cursos

| Método | Ruta           | Descripción                                                      |
| ------ | -------------- | ---------------------------------------------------------------- |
| POST   | `/courses`     | Crea un curso (`level`: `beginner`, `intermediate` o `advanced`) |
| GET    | `/courses`     | Lista los cursos                                                 |
| GET    | `/courses/:id` | Consulta un curso                                                |
| PATCH  | `/courses/:id` | Modifica un curso                                                |
| DELETE | `/courses/:id` | Elimina un curso                                                 |

### Roles y propiedad de cursos

Las cuentas nuevas reciben el rol `student`. Para las cuentas de práctica, registra tres usuarios con contraseñas desechables locales y luego asigna sus roles directamente en la base de desarrollo:

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.test';
UPDATE users SET role = 'teacher' WHERE email = 'teacher@example.test';
UPDATE users SET role = 'student' WHERE email = 'student@example.test';
```

Inicia sesión nuevamente después de cambiar roles. El JWT identifica al usuario; la API obtiene el rol vigente de la base de datos en cada solicitud autenticada. `GET /auth/me` permite comprobar la identidad y el rol. No guardes contraseñas ni tokens reales en scripts o evidencia.

| Acción                | Admin | Docente propietario | Docente ajeno | Estudiante | Sin token |
| --------------------- | ----: | ------------------: | ------------: | ---------: | --------: |
| `POST /courses`       |   201 |                 201 |           201 |        403 |       401 |
| `PATCH /courses/:id`  |   200 |                 200 |           403 |        403 |       401 |
| `DELETE /courses/:id` |   200 |                 403 |           403 |        403 |       401 |

`DELETE /courses/:id` es la ruta exclusiva de administración: requiere un JWT válido y el rol `admin`. Para la demostración de propiedad, usa siempre `PATCH /courses/4` con el mismo cuerpo `{"title":"Updated course"}` y realiza estos cinco casos:

| Caso                | Token                                        | Resultado          | Motivo                                                          |
| ------------------- | -------------------------------------------- | ------------------ | --------------------------------------------------------------- |
| Sin token           | Ninguno                                      | `401 Unauthorized` | La solicitud no tiene una identidad autenticada.                |
| Estudiante          | JWT válido de `student`                      | `403 Forbidden`    | Está autenticado, pero su rol no puede modificar cursos.        |
| Docente ajeno       | JWT válido de un docente distinto al creador | `403 Forbidden`    | Tiene rol de docente, pero el curso pertenece a otra persona.   |
| Docente propietario | JWT válido del docente creador               | `200 OK`           | Tiene el rol permitido y es propietario del curso.              |
| Administrador       | JWT válido de `admin`                        | `200 OK`           | El administrador puede modificar cursos sin ser su propietario. |

Para obtener un caso de propiedad claro, inicia sesión como docente, crea el curso con `POST /courses` y conserva su `id`; usa ese ID en los cinco `PATCH`. El propietario se establece desde la identidad autenticada al crear el curso, no desde el cuerpo enviado por el cliente.

Al crear un curso, el servidor guarda al usuario autenticado como propietario; el cuerpo no acepta ni decide el identificador de propietario. Los cursos anteriores a esta regla pueden quedar sin propietario y solo el administrador podrá modificarlos o eliminarlos. `401` significa que no hay una identidad válida y `403` que la identidad autenticada no tiene permiso.

La identidad autenticada contiene `id`, `email` y `role`. El rol aplica la política general y `createdByUserId` del curso permite comprobar propiedad en el servicio. Los cambios de esquema deben desplegarse mediante migraciones en producción; `DATABASE_SYNCHRONIZE` es solo para desarrollo local.

### Controles para una API pública

- **CORS:** `CORS_ORIGINS` limita los orígenes que el navegador puede usar para leer respuestas. El valor local inicial permite `http://localhost:3000` y `http://localhost:5173`; ajústalo a los orígenes exactos de tu frontend. No uses `*`. CORS no autentica ni bloquea solicitudes de Thunder Client, `curl` o servidores.
- **Rate limit:** la API permite 20 solicitudes por minuto por cliente de red, y `POST /auth/login` permite 5 por minuto. El sexto intento de inicio de sesión dentro de la ventana responde `429 Too Many Requests`, con un mensaje genérico que no revela correo ni contraseña. El contador predeterminado vive en memoria del proceso; en producción con varias instancias usa un almacenamiento compartido o limita en el proxy/API gateway, configurando de forma segura la IP de cliente detrás del proxy.
- **HTTPS/TLS:** fuera de `localhost`, publica la API solo por HTTPS. Configura TLS en el proxy, balanceador o plataforma de despliegue; no transmitas tokens por HTTP. CORS no cifra el tráfico.

Para comprobar CORS desde un navegador, haz una solicitud `fetch` desde un frontend servido en uno de los orígenes permitidos y repite desde un origen que no esté en `CORS_ORIGINS`: el navegador solo permitirá leer la respuesta del origen autorizado. Thunder Client puede probar la ruta y los límites, pero no aplica las restricciones CORS del navegador. Seis solicitudes seguidas a `POST /auth/login` con el mismo cliente deben dar cinco respuestas `200` y luego `429`; espera un minuto antes de repetir. Las rutas que requieren JWT siguen respondiendo `401` sin un token válido incluso desde un origen permitido.

### Componentes transversales y arquitectura de cursos

Las solicitudes pasan por un middleware de registro que asigna `x-request-id` y registra método, ruta sin query string, código HTTP y duración. No registra cuerpos, contraseñas ni tokens. El interceptor global mide cada operación, devuelve la duración en `x-response-time-ms` y registra solo método, ruta y duración; no transforma respuestas ni oculta errores. El filtro global convierte errores HTTP y errores de dominio a la forma `{ "statusCode", "error", "message", "timestamp", "path" }`; los errores inesperados responden con un mensaje genérico, mientras los detalles técnicos quedan solo en el log del servidor. El `ValidationPipe` global conserva la validación y transformación de DTOs, y `ParseIntPipe` valida los IDs numéricos de cursos.

Para comprobar estos componentes con Thunder Client, inicia el servidor y prueba `GET /courses/not-a-number` (`400` por el pipe), `GET /courses/999999` (usa un ID inexistente; `404` del caso de uso y filtro) y una ruta que provoque un error interno solo en el entorno de pruebas (`500` genérico, detalle en el log). En respuestas exitosas revisa los encabezados `x-request-id` y `x-response-time-ms`; el log del servidor contiene método, ruta, estado y duración sin query strings ni credenciales. Para justificar cada componente: token inválido corresponde a un guard (`401`), ID no numérico a un pipe (`400`), recurso inexistente al caso de uso y filtro (`404`), y operación lenta a medición del interceptor.

El módulo de cursos está organizado por responsabilidad:

```text
PATCH /courses/:id -> CoursesController -> UpdateCourseUseCase
                                      -> CourseRepository (findById, save)
                                      <- TypeOrmCourseRepository -> TypeORM/PostgreSQL
```

El controlador traduce HTTP a entradas del caso de uso; `UpdateCourseUseCase` aplica propiedad y reglas de negocio sin depender de HTTP ni TypeORM. Su puerto `CourseRepository` solo declara `findById` y `save`, que son las operaciones que necesita para actualizar. `TypeOrmCourseRepository` implementa el contrato y el módulo lo conecta con `provide`/`useClass`; las otras operaciones de cursos permanecen en `CoursesUseCases`. Las pruebas del caso de actualización usan un repositorio falso y verifican propietario, docente ajeno, estudiante, administrador y curso inexistente sin PostgreSQL.

Ejecuta las pruebas unitarias de esta regla y de la delegación del controlador, sin conectarse a PostgreSQL ni realizar solicitudes de red, con:

```bash
npm test -- update-course
npm test -- src/courses/update-course.use-case.spec.ts src/courses/courses.controller.spec.ts
```

El proyecto usa Jest para las pruebas unitarias; `npm test` ejecuta esa suite. Las pruebas del caso de uso usan un repositorio falso: por eso controlan las respuestas de `findById` y verifican tanto el error de autorización como que `save` no se invoque, sin iniciar HTTP ni PostgreSQL. Los tests HTTP de controles de seguridad y las pruebas e2e conservan Vitest y se ejecutan por separado con `npm run test:security` y `npm run test:e2e`.

### Pruebas e2e y CI

Las pruebas e2e inician la aplicación NestJS y PostgreSQL real. Comprueban la lista pública de cursos, una ruta pública de bienvenida y la ruta protegida `GET /auth/me` con una cuenta temporal registrada en la base de pruebas; esa cuenta se elimina al terminar. No uses la base de desarrollo ni producción.

Para ejecutarlas localmente, crea una base dedicada llamada `coursehub_test` (por ejemplo, con `CREATE DATABASE coursehub_test;` en `psql`) y configura el acceso a PostgreSQL mediante las variables de `.env`. En PowerShell:

```powershell
$env:NODE_ENV = 'test'
$env:DATABASE_NAME = 'coursehub_test'
$env:DATABASE_SYNCHRONIZE = 'true'
npm run test:e2e
```

La sincronización está protegida: el esquema solo se genera automáticamente en modo test si el nombre de la base termina en `_test`. GitHub Actions inicia un PostgreSQL efímero y ejecuta auditoría de dependencias de producción, revisión de dependencias nuevas en pull requests, lint, build, pruebas unitarias, controles de seguridad y e2e. El flujo corre en cada push a `main` y pull request, y también se puede lanzar manualmente desde la pestaña Actions.

### Estudiantes

| Método | Ruta            | Descripción                                                                                      | Códigos            |
| ------ | --------------- | ------------------------------------------------------------------------------------------------ | ------------------ |
| POST   | `/students`     | Crea un estudiante                                                                               | 201, 400, 409      |
| GET    | `/students`     | Lista con filtros opcionales y combinables `career`, `semester` e `isActive`                     | 200, 400           |
| GET    | `/students/:id` | Consulta un estudiante                                                                           | 200, 400, 404      |
| PATCH  | `/students/:id` | Modifica un estudiante                                                                           | 200, 400, 404, 409 |
| DELETE | `/students/:id` | Elimina un estudiante activo y sus matrículas (un estudiante inactivo no se puede eliminar: 400) | 204, 400, 404      |

Campos del estudiante: `name`, `email` (único), `age`, `career`, `semester` (1 a 10) e `isActive`.

### Matrículas

| Método | Ruta                               | Descripción                                                        | Códigos            |
| ------ | ---------------------------------- | ------------------------------------------------------------------ | ------------------ |
| POST   | `/enrollments`                     | Crea una matrícula con `studentId` y `courseId`                    | 201, 400, 404, 409 |
| GET    | `/enrollments`                     | Lista matrículas, con filtros combinables `studentId` y `courseId` | 200, 400           |
| GET    | `/students/:studentId/enrollments` | Matrículas de un estudiante                                        | 200, 400, 404      |
| GET    | `/courses/:courseId/enrollments`   | Matrículas de un curso                                             | 200, 400, 404      |
| DELETE | `/enrollments/:id`                 | Cancela una matrícula                                              | 204, 400, 404      |

Las consultas de matrículas devuelven los datos completos de `student` y `course`.

## Reglas de negocio y códigos HTTP

| Situación                                                        | Código          |
| ---------------------------------------------------------------- | --------------- |
| El estudiante o el curso no existe                               | 404 Not Found   |
| El estudiante está inactivo                                      | 400 Bad Request |
| La matrícula ya existe para esa pareja estudiante-curso          | 409 Conflict    |
| El correo ya pertenece a otro estudiante (al crear o actualizar) | 409 Conflict    |
| Cuerpo, parámetro o filtro inválido                              | 400 Bad Request |
| La matrícula a cancelar no existe                                | 404 Not Found   |

El orden de las comprobaciones al matricular es: existe el estudiante, existe el curso, el estudiante está activo y no hay una matrícula previa.

## Integridad en la base de datos

Además de las reglas del servicio, PostgreSQL las refuerza:

- `students.email` tiene una restricción `UNIQUE`.
- `enrollments` tiene claves foráneas hacia `students` y `courses`, generadas por las relaciones de TypeORM.
- `enrollments` tiene una restricción `UNIQUE` sobre la pareja `studentId` y `courseId`.

Si PostgreSQL rechaza un duplicado, el servicio lo traduce a 409 en lugar de devolver un error 500.

## Fecha de matrícula

Cada matrícula guarda `createdAt`, y el listado se devuelve ordenado de la más reciente a la más antigua. La fecha la genera el servidor al crear el registro (`@CreateDateColumn`) y no se acepta como dato del cliente. Si el cliente la enviara, podría falsificar el momento de una inscripción o alterar el orden del historial. El `ValidationPipe` rechaza con 400 cualquier campo que no esté declarado en el DTO.

## Validación global

`main.ts` activa un `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted` y `transform`. Los identificadores de ruta (`:id`, `:studentId`, `:courseId`) pasan por `ParseIntPipe`, y los filtros de matrículas se validan con `QueryEnrollmentsDto`.

## Demostración

El script `demo-semana5.ps1` ejecuta los siete casos de la práctica y cinco pruebas adicionales del contrato HTTP. Guarda todo en `evidencia-semana5.txt`, que incluye las respuestas reales de cada caso y la verificación de las restricciones directamente en PostgreSQL.

    powershell -ExecutionPolicy Bypass -File .\demo-semana5.ps1

Con la API corriendo en otra terminal, el script se detiene en el caso 3 para que reinicies la API y confirmes que los datos siguen ahí.

1. Crear un curso y un estudiante activo.
2. Crear una matrícula válida.
3. Reiniciar la API y consultar la misma matrícula.
4. Matrícula duplicada: responde 409.
5. Estudiante inactivo: responde 400.
6. Filtrar matrículas por estudiante y por curso.
7. Cancelar la matrícula y comprobar que ya no se encuentra.
