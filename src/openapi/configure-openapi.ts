import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import {
  ApiErrorResponse,
  CourseListResponse,
  CourseResponse,
  EnrollmentListResponse,
  EnrollmentResponse,
  LoginResponse,
  RegisteredUserResponse,
  StudentResponse,
  UserResponse,
} from './api-models.js';

export function configureOpenApi(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('CourseHub API')
    .setDescription(
      'Contrato público para autenticación, cursos, estudiantes y matrículas. Las rutas se sirven bajo /api/v1.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [
      ApiErrorResponse,
      CourseListResponse,
      CourseResponse,
      EnrollmentListResponse,
      EnrollmentResponse,
      LoginResponse,
      RegisteredUserResponse,
      StudentResponse,
      UserResponse,
    ],
  });
  SwaggerModule.setup('v1/docs', app, document, {
    jsonDocumentUrl: 'v1/docs-json',
    useGlobalPrefix: true,
  });
}
