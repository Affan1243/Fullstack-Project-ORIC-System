import 'reflect-metadata';
import { ForbiddenException, NestApplicationOptions, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { REFRESH_COOKIE } from './auth/auth.controller';
import { HttpExceptionFilter } from './common/http-exception.filter';

export async function createApp(options?: NestApplicationOptions) {
  const app = await NestFactory.create(AppModule, options ?? {});
  const config = app.get(ConfigService);
  const origin = config.getOrThrow<string>('FRONTEND_ORIGIN');
  const production = config.get('NODE_ENV') === 'production';
  app.setGlobalPrefix('api');
  app.use(helmet(production ? {} : { contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.enableCors({ origin: [origin], credentials: true });
  app.use(cookieParser());
  app.use('/api/auth', (request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    const source = request.headers.origin;
    const host = request.get('host');
    const sameOrigin = host && [`http://${host}`, `https://${host}`].includes(source ?? '');
    if (request.method === 'POST' && source && source !== origin && !sameOrigin) {
      return next(new ForbiddenException('Request origin is not allowed'));
    }
    next();
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter());

  const swagger = new DocumentBuilder().setTitle('ResearchHub API')
    .setDescription('Accounts, research workflows, projects, documents, publications, suggestions, and analytics.')
    .setVersion('1.0').addBearerAuth().addCookieAuth(REFRESH_COOKIE).build();
  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, swagger));
  app.enableShutdownHooks();
  return app;
}

async function bootstrap() {
  const app = await createApp();
  await app.listen(app.get(ConfigService).getOrThrow<number>('PORT'));
}

if (require.main === module) void bootstrap();
