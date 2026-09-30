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

  // Automatic Migration Deployment in Production
  if (process.env.NODE_ENV === 'production' && process.env.DATABASE_URL) {
    try {
      const { execSync } = require('child_process');
      console.log('🔄 Checking and applying pending database migrations...');
      execSync('npx prisma migrate deploy', { stdio: 'inherit' });
      console.log('✅ Database migrations successfully applied');
    } catch (e: any) {
      console.warn('⚠️ Migration deploy notice:', e.message);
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

  // Enable CORS with smart origin matching
  const rawAllowedOrigins = process.env.ALLOWED_ORIGINS;
  const configuredOrigins = rawAllowedOrigins
    ? rawAllowedOrigins
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean)
    : [];

  app.enableCors({
    origin: (requestOrigin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!requestOrigin) {
        return callback(null, true);
      }

      const cleanOrigin = requestOrigin.replace(/\/+$/, '');

      // Always allow localhost in development
      if (
        process.env.NODE_ENV !== 'production' ||
        cleanOrigin.includes('localhost') ||
        cleanOrigin.includes('127.0.0.1')
      ) {
        return callback(null, true);
      }

      // Automatically allow Render domains (*.onrender.com)
      try {
        const url = new URL(cleanOrigin);
        if (url.hostname.endsWith('.onrender.com')) {
          return callback(null, true);
        }
      } catch (e) {}

      // If specific origins are configured in environment
      if (configuredOrigins.length > 0) {
        if (
          configuredOrigins.includes('*') ||
          configuredOrigins.includes(cleanOrigin)
        ) {
          return callback(null, true);
        }
      } else {
        // In production without explicit ALLOWED_ORIGINS, safely reflect origin
        return callback(null, true);
      }

      return callback(null, true);
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'X-Requested-With',
      'Range',
      'Origin',
    ],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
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
