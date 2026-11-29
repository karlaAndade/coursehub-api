import { ApiProperty } from '@nestjs/swagger';

export class ApiErrorResponse {
  @ApiProperty({ example: 401 })
  statusCode: number;

  @ApiProperty({ example: 'Unauthorized' })
  error: string;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message: string | string[];

  @ApiProperty({ format: 'date-time' })
  timestamp: string;

  @ApiProperty({ example: '/api/v1/courses' })
  path: string;
}

export class UserResponse {
  @ApiProperty({ example: 12 })
  id: number;

  @ApiProperty({ example: 'learner@example.test' })
  email: string;

  @ApiProperty({ enum: ['admin', 'teacher', 'student'], example: 'student' })
  role: string;
}

export class RegisteredUserResponse extends UserResponse {
  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export class LoginResponse {
  @ApiProperty({ description: 'JWT access token; send it as a Bearer token.' })
  accessToken: string;

  @ApiProperty({ type: UserResponse })
  user: UserResponse;
}

export class CourseResponse {
  @ApiProperty({ example: 4 })
  id: number;

  @ApiProperty({ example: 'Introduction to programming' })
  title: string;

  @ApiProperty({ enum: ['beginner', 'intermediate', 'advanced'] })
  level: string;

  @ApiProperty({ nullable: true, example: 12 })
  createdByUserId: number | null;
}

export class CourseListResponse {
  @ApiProperty({ type: [CourseResponse] })
  items: CourseResponse[];

  @ApiProperty({
    example: { total: 25, page: 1, limit: 10, totalPages: 3 },
    type: 'object',
    properties: {
      total: { type: 'number' },
      page: { type: 'number' },
      limit: { type: 'number' },
      totalPages: { type: 'number' },
    },
  })
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export class StudentResponse {
  @ApiProperty({ example: 15 })
  id: number;

  @ApiProperty({ example: 'Ada Lovelace' })
  name: string;

  @ApiProperty({ example: 'ada@example.test' })
  email: string;

  @ApiProperty({ example: 22 })
  age: number;

  @ApiProperty({ example: 'Computer Science' })
  career: string;

  @ApiProperty({ example: 3, minimum: 1, maximum: 10 })
  semester: number;

  @ApiProperty({ example: true })
  isActive: boolean;
}

export class EnrollmentResponse {
  @ApiProperty({ example: 26 })
  id: number;

  @ApiProperty({ type: StudentResponse })
  student: StudentResponse;

  @ApiProperty({ type: CourseResponse })
  course: CourseResponse;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export class EnrollmentListResponse {
  @ApiProperty({ type: [EnrollmentResponse] })
  items: EnrollmentResponse[];

  @ApiProperty({
    type: 'object',
    properties: {
      total: { type: 'number' },
      page: { type: 'number' },
      limit: { type: 'number' },
    },
  })
  meta: { total: number; page: number; limit: number };
}
