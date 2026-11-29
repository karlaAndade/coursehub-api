import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiConflictResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from './types/jwt-payload.type.js';
import {
  ApiErrorResponse,
  LoginResponse,
  RegisteredUserResponse,
  UserResponse,
} from '../openapi/api-models.js';

type RequestWithUser = Request & { user: AuthenticatedUser };

@ApiTags('Autenticación')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar una cuenta de estudiante' })
  @ApiCreatedResponse({ type: RegisteredUserResponse })
  @ApiBadRequestResponse({
    description: 'Formato de datos inválido',
    type: ApiErrorResponse,
  })
  @ApiConflictResponse({
    description: 'El correo ya está registrado',
    type: ApiErrorResponse,
  })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Iniciar sesión y obtener un JWT' })
  @ApiOkResponse({ type: LoginResponse })
  @ApiBadRequestResponse({
    description: 'Formato de datos inválido',
    type: ApiErrorResponse,
  })
  @ApiUnauthorizedResponse({
    description: 'Credenciales inválidas',
    type: ApiErrorResponse,
  })
  @ApiTooManyRequestsResponse({
    description: 'Límite de intentos alcanzado',
    type: ApiErrorResponse,
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Consultar la identidad autenticada' })
  @ApiOkResponse({ type: UserResponse })
  @ApiUnauthorizedResponse({
    description: 'Token ausente, inválido o expirado',
    type: ApiErrorResponse,
  })
  me(@Req() request: RequestWithUser) {
    return request.user;
  }
}
