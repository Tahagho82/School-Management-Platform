import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { LoginDto } from './dto/login.dto';
import { AuditAction, AuditResource } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private auditLogService: AuditLogService,
    private configService: ConfigService,
  ) {}

  async validateUser(username: string, pass: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ username: username }, { email: username }],
      },
      include: {
        school: true,
        studentProfile: true,
        teacherProfile: true,
        counselorProfile: true,
        parentProfile: {
          include: {
            children: {
              include: {
                student: {
                  include: {
                    user: { select: SAFE_USER_SELECT },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      return null;
    }

    if (!user.isActive) {
      throw new UnauthorizedException('حساب کاربری شما غیرفعال شده است');
    }

    if (user.school && !user.school.isActive && user.role !== 'SUPER_ADMIN') {
      throw new UnauthorizedException('مدرسه شما در حال حاضر غیرفعال است');
    }

    const { passwordHash, refreshTokenHash, ...result } = user;
    return result;
  }

  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string) {
    let user;
    try {
      user = await this.validateUser(loginDto.username, loginDto.password);
    } catch (err) {
      await this.auditLogService.log({
        actorUserId: null,
        action: AuditAction.LOGIN_FAILED,
        resource: AuditResource.USER,
        success: false,
        reason: err.message,
        metadata: { username: loginDto.username },
        ipAddress,
        userAgent,
      });
      throw err;
    }

    if (!user) {
      await this.auditLogService.log({
        actorUserId: null,
        action: AuditAction.LOGIN_FAILED,
        resource: AuditResource.USER,
        success: false,
        reason: 'INVALID_CREDENTIALS',
        metadata: { username: loginDto.username },
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException('نام کاربری یا کلمه عبور اشتباه است');
    }

    const tokens = await this.getTokens(user.id, user.username, user.role, user.schoolId);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: user.schoolId,
      action: AuditAction.LOGIN,
      resource: AuditResource.USER,
      resourceId: user.id,
      success: true,
      metadata: { username: user.username, role: user.role },
      ipAddress,
      userAgent,
    });

    return {
      user,
      ...tokens,
    };
  }

  async logout(userId: string, ipAddress?: string, userAgent?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { schoolId: true, username: true },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });

    await this.auditLogService.log({
      actorUserId: userId,
      schoolId: user?.schoolId,
      action: AuditAction.LOGOUT,
      resource: AuditResource.USER,
      resourceId: userId,
      success: true,
      metadata: { username: user?.username },
      ipAddress,
      userAgent,
    });

    return { success: true, message: 'با موفقیت خارج شدید' };
  }

  async refreshTokens(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('رفرش توکن الزامی است');
    }

    try {
      const isProd = process.env.NODE_ENV === 'production';
      const refreshSecret =
        this.configService.get<string>('JWT_REFRESH_SECRET') ||
        process.env.JWT_REFRESH_SECRET ||
        (isProd ? undefined : 'super_secret_school_jwt_refresh_key_2026_modern');

      if (!refreshSecret) {
        throw new Error('FATAL: JWT_REFRESH_SECRET environment variable is missing.');
      }

      const payload = this.jwtService.verify(refreshToken, {
        secret: refreshSecret,
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || !user.refreshTokenHash) {
        throw new UnauthorizedException('کاربر یا جلسه ورود نامعتبر است');
      }

      if (!user.isActive) {
        throw new UnauthorizedException('حساب کاربری شما غیرفعال شده است');
      }

      if (user.schoolId) {
        const school = await this.prisma.school.findUnique({
          where: { id: user.schoolId },
          select: { isActive: true },
        });
        if (school && !school.isActive && user.role !== 'SUPER_ADMIN') {
          throw new UnauthorizedException('مدرسه شما در حال حاضر غیرفعال است');
        }
      }

      const refreshTokenMatches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!refreshTokenMatches) {
        throw new UnauthorizedException('توکن نامعتبر یا منقضی شده است');
      }

      const tokens = await this.getTokens(user.id, user.username, user.role, user.schoolId);
      await this.updateRefreshToken(user.id, tokens.refreshToken);

      return tokens;
    } catch (err) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException('اعتبارسنجی رفرش توکن با خطا مواجه شد');
    }
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        school: true,
        studentProfile: {
          include: { counselor: { include: { user: { select: SAFE_USER_SELECT } } } },
        },
        teacherProfile: true,
        counselorProfile: true,
        parentProfile: {
          include: {
            children: {
              include: {
                student: {
                  include: {
                    user: { select: SAFE_USER_SELECT },
                    enrollments: {
                      include: { class: { select: { id: true, name: true, gradeLevel: true } } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('کاربر یافت نشد');
    }

    const { passwordHash, refreshTokenHash, ...result } = user;
    return result;
  }

  private async updateRefreshToken(userId: string, refreshToken: string) {
    const hash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: hash },
    });
  }

  private async getTokens(userId: string, username: string, role: string, schoolId?: string | null) {
    const isProd = process.env.NODE_ENV === 'production';
    const jwtSecret =
      this.configService.get<string>('JWT_SECRET') ||
      process.env.JWT_SECRET ||
      (isProd ? undefined : 'super_secret_school_jwt_access_key_2026_modern');

    if (!jwtSecret) {
      throw new Error('FATAL: JWT_SECRET environment variable is missing.');
    }

    const jwtExpiresIn =
      this.configService.get<string>('JWT_EXPIRES_IN') ||
      process.env.JWT_EXPIRES_IN ||
      '1h';

    const jwtRefreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ||
      process.env.JWT_REFRESH_SECRET ||
      (isProd ? undefined : 'super_secret_school_jwt_refresh_key_2026_modern');

    if (!jwtRefreshSecret) {
      throw new Error('FATAL: JWT_REFRESH_SECRET environment variable is missing.');
    }

    const jwtRefreshExpiresIn =
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ||
      process.env.JWT_REFRESH_EXPIRES_IN ||
      '7d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        {
          sub: userId,
          username,
          role,
          schoolId,
        },
        {
          secret: jwtSecret,
          expiresIn: jwtExpiresIn,
        },
      ),
      this.jwtService.signAsync(
        {
          sub: userId,
          username,
          role,
        },
        {
          secret: jwtRefreshSecret,
          expiresIn: jwtRefreshExpiresIn,
        },
      ),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
}
