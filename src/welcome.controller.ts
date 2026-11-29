import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WelcomeService } from './welcome.service.js';

@ApiTags('Servicio')
@Controller({ path: 'welcome', version: '1' })
export class WelcomeController {
  constructor(private readonly welcomeService: WelcomeService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener el mensaje de bienvenida' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Bienvenido a coursehub API' },
      },
    },
  })
  getWelcome(): { message: string } {
    return this.welcomeService.getMessage();
  }
}
