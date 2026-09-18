import { Controller, Get, Post, Query, HttpStatus, Res } from '@nestjs/common';
import { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../common/prisma/prisma.service';
import { seedDatabase } from '../../common/prisma/seed-data';

@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  rootCheck() {
    return {
      status: 'ok',
      name: 'School Management Platform API',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }

  @Public()
  @Get('health')
  async check(@Res() res: Response) {
    let dbStatus = 'up';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      dbStatus = 'down';
    }

    const isHealthy = dbStatus === 'up';
    const userCount = await this.prisma.user.count().catch(() => 0);
    const responsePayload = {
      status: isHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        api: 'up',
        database: dbStatus,
      },
      stats: {
        totalUsers: userCount,
        isSeeded: userCount > 0,
      },
    };

    return res
      .status(isHealthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
      .json(responsePayload);
  }

  @Public()
  @Get('health/seed')
  async seedViaGet(@Query('force') force: string, @Res() res: Response) {
    return this.runSeed(force === 'true', res);
  }

  @Public()
  @Post('health/seed')
  async seedViaPost(@Query('force') force: string, @Res() res: Response) {
    return this.runSeed(force === 'true', res);
  }

  private async runSeed(force: boolean, res: Response) {
    try {
      const userCount = await this.prisma.user.count().catch(() => 0);
      if (userCount > 0 && !force) {
        return res.status(HttpStatus.OK).json({
          status: 'already_seeded',
          message: 'دیتابیس در حال حاضر دارای اطلاعات کاربران است.',
          totalUsers: userCount,
        });
      }

      await seedDatabase(this.prisma);
      const newCount = await this.prisma.user.count();

      return res.status(HttpStatus.OK).json({
        status: 'success',
        message: 'اطلاعات اولیه با موفقیت در دیتابیس ثبت شد. اکنون می‌توانید با حساب‌های دمویی وارد شوید.',
        totalUsers: newCount,
        defaultUsers: ['superadmin', 'schooladmin', 'viceprincipal', 'teacher', 'counselor', 'student', 'parent'],
        defaultPassword: 'Password123!',
      });
    } catch (error: any) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: 'error',
        message: 'خطا در ثبت اطلاعات دیتابیس: ' + error.message,
      });
    }
  }
}

