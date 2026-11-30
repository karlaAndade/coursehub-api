import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CoursesUseCases } from './application/courses.use-cases.js';
import { UpdateCourseUseCase } from './application/update-course.use-case.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../auth/types/jwt-payload.type.js';
import { UserRole } from '../users/user-role.enum.js';
import {
  ApiErrorResponse,
  CourseListResponse,
  CourseResponse,
} from '../openapi/api-models.js';
import { CoursesGateway } from './courses.gateway.js';

type RequestWithUser = Request & { user: AuthenticatedUser };

@ApiTags('Cursos')
@Controller({ path: 'courses', version: '1' })
export class CoursesController {
  constructor(
    private readonly courses: CoursesUseCases,
    private readonly updateCourse: UpdateCourseUseCase,
    private readonly coursesGateway: CoursesGateway,
  ) {}
  @Get()
  @ApiOperation({ summary: 'Listar cursos con paginación y ordenamiento' })
  @ApiOkResponse({ type: CourseListResponse })
  @ApiBadRequestResponse({
    description: 'Parámetros de consulta inválidos',
    type: ApiErrorResponse,
  })
  @ApiQuery({
    name: 'level',
    required: false,
    enum: ['beginner', 'intermediate', 'advanced'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number, minimum: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    minimum: 1,
    maximum: 50,
  })
  @ApiQuery({ name: 'sortBy', required: false, enum: ['id', 'title', 'level'] })
  @ApiQuery({ name: 'order', required: false, enum: ['ASC', 'DESC'] })
  findAll(@Query() query: CoursesQueryDto) {
    return this.courses.findAll(query);
  }
  @Get(':id')
  @ApiOperation({ summary: 'Consultar un curso por ID' })
  @ApiOkResponse({ type: CourseResponse })
  @ApiBadRequestResponse({
    description: 'El ID debe ser entero',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Curso inexistente',
    type: ApiErrorResponse,
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.courses.findOne(id);
  }
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Crear un curso (docente o administrador)' })
  @ApiCreatedResponse({ type: CourseResponse })
  @ApiBadRequestResponse({
    description: 'Datos del curso inválidos',
    type: ApiErrorResponse,
  })
  @ApiUnauthorizedResponse({
    description: 'Token ausente o inválido',
    type: ApiErrorResponse,
  })
  @ApiForbiddenResponse({
    description: 'Se requiere rol teacher o admin',
    type: ApiErrorResponse,
  })
  async create(
    @Body() createCourseDto: CreateCourseDto,
    @Req() request: RequestWithUser,
  ) {
    const course = await this.courses.create(createCourseDto, request.user);
    this.coursesGateway.publishCourseCreated(course);
    return course;
  }
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary: 'Actualizar un curso propio (docente) o cualquier curso (admin)',
  })
  @ApiOkResponse({ type: CourseResponse })
  @ApiBadRequestResponse({
    description: 'ID o datos del curso inválidos',
    type: ApiErrorResponse,
  })
  @ApiUnauthorizedResponse({
    description: 'Token ausente o inválido',
    type: ApiErrorResponse,
  })
  @ApiForbiddenResponse({
    description: 'Rol insuficiente o curso ajeno',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Curso inexistente',
    type: ApiErrorResponse,
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCourseDto,
    @Req() request: RequestWithUser,
  ) {
    return this.updateCourse.execute(id, body, request.user);
  }
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Eliminar un curso (solo administrador)' })
  @ApiOkResponse({ type: CourseResponse })
  @ApiUnauthorizedResponse({
    description: 'Token ausente o inválido',
    type: ApiErrorResponse,
  })
  @ApiForbiddenResponse({
    description: 'Se requiere rol admin',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Curso inexistente',
    type: ApiErrorResponse,
  })
  @ApiBadRequestResponse({
    description: 'El ID debe ser entero',
    type: ApiErrorResponse,
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.courses.remove(id);
  }
}
