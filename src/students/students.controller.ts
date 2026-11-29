import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { StudentsService } from './students.service.js';
import { CreateStudentDto } from './dto/create-student.dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto/update-student.dto.js';
import { ApiErrorResponse, StudentResponse } from '../openapi/api-models.js';

@ApiTags('Estudiantes')
@Controller({ path: 'students', version: '1' })
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un estudiante' })
  @ApiCreatedResponse({ type: StudentResponse })
  @ApiBadRequestResponse({
    description: 'Datos inválidos',
    type: ApiErrorResponse,
  })
  @ApiConflictResponse({
    description: 'El correo ya está registrado',
    type: ApiErrorResponse,
  })
  create(@Body() dto: CreateStudentDto) {
    return this.studentsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar estudiantes con filtros opcionales' })
  @ApiOkResponse({ type: StudentResponse, isArray: true })
  @ApiQuery({ name: 'career', required: false, type: String })
  @ApiQuery({ name: 'semester', required: false, type: Number })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  findAll(
    @Query('career') career?: string,
    @Query('semester', new ParseIntPipe({ optional: true }))
    semester?: number,
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ) {
    return this.studentsService.findAll({ career, semester, isActive });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar un estudiante por ID' })
  @ApiOkResponse({ type: StudentResponse })
  @ApiBadRequestResponse({
    description: 'El ID debe ser entero',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante inexistente',
    type: ApiErrorResponse,
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.studentsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un estudiante' })
  @ApiOkResponse({ type: StudentResponse })
  @ApiBadRequestResponse({
    description: 'Datos inválidos',
    type: ApiErrorResponse,
  })
  @ApiConflictResponse({
    description: 'El correo ya está registrado',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante inexistente',
    type: ApiErrorResponse,
  })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStudentDto) {
    return this.studentsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un estudiante activo' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({
    description: 'El ID debe ser entero o el estudiante está inactivo',
    type: ApiErrorResponse,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante inexistente',
    type: ApiErrorResponse,
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.studentsService.remove(id);
  }
}
