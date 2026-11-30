import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, In } from 'typeorm';
import request from 'supertest';
import { io } from 'socket.io-client';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { configureOpenApi } from '../src/openapi/configure-openapi.js';
import { Course } from '../src/courses/entities/course.entity.js';
import { User } from '../src/users/entities/user.entity.js';
import { UserRole } from '../src/users/user-role.enum.js';

describe('CourseHub API (e2e)', () => {
  let app: INestApplication;
  let teacherId: number;
  let teacherToken: string;
  let studentToken: string;
  const runId = randomUUID();
  const teacherEmail = `e2e-teacher-${runId}@example.com`;
  const studentEmail = `e2e-student-${runId}@example.com`;
  const password = 'e2e-only-password';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    configureOpenApi(app);
    await app.listen(0);

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: teacherEmail, password })
      .expect(201)
      .then(({ body }) => {
        teacherId = body.id;
      });

    const dataSource = app.get(DataSource);
    await dataSource
      .getRepository(User)
      .update({ id: teacherId }, { role: UserRole.TEACHER });

    const teacherLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: teacherEmail, password })
      .expect(200);
    teacherToken = teacherLogin.body.accessToken;

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: studentEmail, password })
      .expect(201);

    const studentLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: studentEmail, password })
      .expect(200);
    studentToken = studentLogin.body.accessToken;
  });

  afterEach(async () => {
    if (!app || !teacherId) return;

    await app
      .get(DataSource)
      .getRepository(Course)
      .delete({ createdByUserId: teacherId });
  });

  afterAll(async () => {
    if (!app) return;

    try {
      const dataSource = app.get(DataSource);
      if (dataSource.isInitialized) {
        if (teacherId) {
          await dataSource
            .getRepository(Course)
            .delete({ createdByUserId: teacherId });
        }
        await dataSource
          .getRepository(User)
          .delete({ email: In([teacherEmail, studentEmail]) });
      }
    } finally {
      await app.close();
    }
  });

  it('serves the public course list from the test database', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/courses')
      .expect(200);

    expect(response.body.items).toEqual(expect.any(Array));
    expect(response.body.meta).toMatchObject({
      page: 1,
      limit: 10,
      total: expect.any(Number),
      totalPages: expect.any(Number),
    });
  });

  it('serves the public welcome route over HTTP', () => {
    return request(app.getHttpServer())
      .get('/api/v1/welcome')
      .expect(200)
      .expect({ message: 'Bienvenido a coursehub API' });
  });

  it('publishes the versioned OpenAPI contract and documents protected routes', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/docs-json')
      .expect(200);

    expect(response.body.info.version).toBe('1.0.0');
    expect(response.body.paths).toHaveProperty('/api/v1/auth/register');
    expect(response.body.paths).toHaveProperty('/api/v1/auth/login');
    expect(response.body.paths).toHaveProperty('/api/v1/courses');
    expect(response.body.paths).toHaveProperty('/api/v1/courses/{id}');
    expect(response.body.paths).toHaveProperty('/api/v1/students');
    expect(response.body.paths).toHaveProperty('/api/v1/students/{id}');
    expect(response.body.paths).toHaveProperty('/api/v1/enrollments');
    expect(response.body.paths).toHaveProperty(
      '/api/v1/students/{studentId}/enrollments',
    );
    expect(response.body.components.schemas).toHaveProperty('CreateCourseDto');
    expect(response.body.components.schemas).toHaveProperty('CreateStudentDto');
    expect(response.body.components.schemas).toHaveProperty(
      'CreateEnrollmentDto',
    );
    expect(response.body.paths['/api/v1/auth/me'].get.security).toContainEqual({
      bearer: [],
    });
    expect(response.body.paths['/api/v1/auth/me'].get.responses).toHaveProperty(
      '401',
    );
    expect(
      response.body.paths['/api/v1/courses'].post.responses,
    ).toHaveProperty('401');
    expect(
      response.body.paths['/api/v1/courses'].post.responses,
    ).toHaveProperty('403');
    expect(
      response.body.components.schemas.RegisterDto.properties.password,
    ).toMatchObject({ writeOnly: true });
    expect(
      response.body.components.schemas.RegisteredUserResponse.properties,
    ).not.toHaveProperty('password');
    expect(response.body.components.securitySchemes.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
  });

  it('authenticates a persisted test user on a protected route', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer ' + studentToken)
      .expect(200);

    expect(response.body).toMatchObject({
      id: expect.any(Number),
      email: studentEmail,
      role: 'student',
    });
  });

  it('allows a teacher to create a course owned by their account', async () => {
    const title = `e2e-course-${runId}`;
    const response = await request(app.getHttpServer())
      .post('/api/v1/courses')
      .set('Authorization', 'Bearer ' + teacherToken)
      .send({ title, level: 'beginner' })
      .expect(201);

    expect(response.body).toMatchObject({
      id: expect.any(Number),
      title,
      level: 'beginner',
      createdByUserId: teacherId,
    });

    await request(app.getHttpServer())
      .get(`/api/v1/courses/${response.body.id}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          id: response.body.id,
          title,
          createdByUserId: teacherId,
        });
      });
  });

  it('broadcasts a public WebSocket event after a teacher creates a course', async () => {
    const address = app.getHttpServer().address();
    if (!address || typeof address === 'string') {
      throw new Error('The e2e HTTP server has no TCP address.');
    }

    const socket = io(`http://127.0.0.1:${address.port}/events`, {
      transports: ['websocket'],
    });

    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error('WebSocket connection timed out.')),
          5_000,
        );
        socket.once('connect', () => {
          clearTimeout(timeout);
          resolve();
        });
        socket.once('connect_error', (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });

      const event = new Promise<unknown>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error('Course event was not received.')),
          5_000,
        );
        socket.once('course.created', (payload: unknown) => {
          clearTimeout(timeout);
          resolve(payload);
        });
      });

      const receivedEvents: unknown[] = [];
      socket.on('course.created', (payload: unknown) => {
        receivedEvents.push(payload);
      });

      await request(app.getHttpServer())
        .post('/api/v1/courses')
        .set('Authorization', 'Bearer ' + studentToken)
        .send({ title: `forbidden-ws-${runId}`, level: 'beginner' })
        .expect(403);

      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(receivedEvents).toHaveLength(0);

      const title = `ws-course-${runId}`;
      await request(app.getHttpServer())
        .post('/api/v1/courses')
        .set('Authorization', 'Bearer ' + teacherToken)
        .send({ title, level: 'beginner' })
        .expect(201);

      await expect(event).resolves.toEqual({
        id: expect.any(Number),
        title,
        level: 'beginner',
      });
    } finally {
      socket.disconnect();
    }
  });

  it('rejects course creation without an access token', () => {
    return request(app.getHttpServer())
      .post('/api/v1/courses')
      .send({ title: `unauthenticated-${runId}`, level: 'beginner' })
      .expect(401);
  });

  it('forbids a student from creating a course', () => {
    return request(app.getHttpServer())
      .post('/api/v1/courses')
      .set('Authorization', 'Bearer ' + studentToken)
      .send({ title: `forbidden-${runId}`, level: 'beginner' })
      .expect(403);
  });
});
