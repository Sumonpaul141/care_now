import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { API_PREFIX, DEFAULT_PORT } from './common/constants/app.constants';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';
import { requestIdMiddleware } from './common/middleware/request-id.middleware';
import { GlobalValidationPipe } from './common/pipes/global-validation.pipe';
import type { EnvConfig } from './shared/config/env.validation';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService<EnvConfig, true>);

  app.use(requestIdMiddleware);
  app.setGlobalPrefix(API_PREFIX);
  app.enableCors({
    origin: config.get('CORS_ORIGIN', { infer: true }).split(',').map((origin) => origin.trim()),
    credentials: true,
  });
  app.useGlobalPipes(new GlobalValidationPipe());
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new ResponseTransformInterceptor(app.get(Reflector)),
  );
  app.enableShutdownHooks();

  const port = config.get('PORT', { infer: true }) ?? DEFAULT_PORT;
  await app.listen(port);

  Logger.log(`API listening on http://localhost:${port}/${API_PREFIX}`, 'Bootstrap');
}

void bootstrap();
