import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { configureOpenApi } from './openapi/configure-openapi.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  configureApp(app);
  configureOpenApi(app);

  await app.listen(config.getOrThrow<number>('PORT'));
}

bootstrap();
