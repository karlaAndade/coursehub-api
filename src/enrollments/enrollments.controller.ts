import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { EnrollmentsService } from './enrollments.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { QueryEnrollmentsDto } from './dto/query-enrollments.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  ApiErrorResponse,
  EnrollmentListResponse,
  EnrollmentResponse,
} from '../openapi/api-models.js';

@ApiTags('Matrículas')
@Controller({ path: '', version: '1' })
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post('enrollments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Matricular un estudiante en un curso' })
  @ApiCreatedResponse({ type: EnrollmentResponse })
  @ApiUnauthorizedResponse({
    description: 'Token ausente o inválido',
    type: ApiErrorResponse,
  })
  @ApiBadRequestResponse({
    description: 'IDs inválidos o estudiante inactivo',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante o curso inexistente',
    type: ApiErrorResponse,
  })
  @ApiConflictResponse({
    description: 'El estudiante ya está matriculado',
    type: ApiErrorResponse,
  })
  create(@Body() dto: CreateEnrollmentDto) {
    return this.enrollmentsService.create(dto);
  }

  @Get('enrollments')
  @ApiOperation({ summary: 'Listar matrículas con filtros y paginación' })
  @ApiOkResponse({ type: EnrollmentListResponse })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'studentId', required: false, type: Number })
  @ApiQuery({ name: 'courseId', required: false, type: Number })
  @ApiQuery({ name: 'activeOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'page', required: false, type: Number, minimum: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    minimum: 1,
    maximum: 50,
  })
  findAll(@Query() query: QueryEnrollmentsDto) {
    return this.enrollmentsService.findAll(query);
  }

  @Get('students/:studentId/enrollments')
  @ApiOperation({ summary: 'Listar matrículas de un estudiante' })
  @ApiOkResponse({ type: EnrollmentResponse, isArray: true })
  @ApiBadRequestResponse({
    description: 'El ID debe ser entero',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante inexistente',
    type: ApiErrorResponse,
  })
  findByStudent(@Param('studentId', ParseIntPipe) studentId: number) {
    return this.enrollmentsService.findByStudent(studentId);
  }

  @Get('courses/:courseId/enrollments')
  @ApiOperation({ summary: 'Listar matrículas de un curso' })
  @ApiOkResponse({ type: EnrollmentResponse, isArray: true })
  @ApiBadRequestResponse({
    description: 'El ID debe ser entero',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Curso inexistente',
    type: ApiErrorResponse,
  })
  findByCourse(@Param('courseId', ParseIntPipe) courseId: number) {
    return this.enrollmentsService.findByCourse(courseId);
  }

  @Delete('enrollments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una matrícula' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({
    description: 'El ID debe ser entero',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Matrícula inexistente',
    type: ApiErrorResponse,
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.enrollmentsService.remove(id);
  }
}
