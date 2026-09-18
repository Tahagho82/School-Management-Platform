import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const nodeEnv = process.env.NODE_ENV;
  const jwtSecret = process.env.JWT_SECRET;
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;

  if (nodeEnv === 'production') {
    if (!jwtSecret || jwtSecret.length < 32) {
      console.error(
        'FATAL: JWT_SECRET must be configured and at least 32 characters long in production mode.',
      );
      process.exit(1);
    }
    if (!jwtRefreshSecret || jwtRefreshSecret.length < 32) {
      console.error(
        'FATAL: JWT_REFRESH_SECRET must be configured and at least 32 characters long in production mode.',
      );
      process.exit(1);
    }
  } else {
    if (!jwtSecret || !jwtRefreshSecret) {
      console.warn(
        '⚠️ WARNING: Running with default JWT secrets in non-production environment. Set JWT_SECRET and JWT_REFRESH_SECRET in production.',
      );
    }
  }

  const app = await NestFactory.create(AppModule);

  // Global Exception Filter
  app.useGlobalFilters(new AllExceptionsFilter());

  // Set global prefix
  app.setGlobalPrefix('api');

  // HTTP Security Headers
  app.use((req: any, res: any, next: any) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Enable CORS
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:3000', 'http://localhost:3001'];

  app.enableCors({
    origin: process.env.NODE_ENV === 'production' && process.env.ALLOWED_ORIGINS ? allowedOrigins : true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Enable global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  const port = process.env.PORT || 4000;
  await app.listen(port, '0.0.0.0');
  console.log(`🚀 School Management Platform Backend running on http://0.0.0.0:${port}/api`);
}

bootstrap();
