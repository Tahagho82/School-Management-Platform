import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  username: string;
  role: string;
  schoolId?: string | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    const isProd = process.env.NODE_ENV === 'production';
    const secret =
      configService.get<string>('JWT_SECRET') ||
      process.env.JWT_SECRET ||
      (isProd ? undefined : 'super_secret_school_jwt_access_key_2026_modern');

    if (!secret) {
      throw new Error('FATAL: JWT_SECRET environment variable is missing.');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        school: { select: { id: true, name: true, code: true, isActive: true } },
        studentProfile: true,
        teacherProfile: true,
        counselorProfile: true,
        parentProfile: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('حساب کاربری یافت نشد یا غیرفعال است');
    }

    if (user.school && !user.school.isActive && user.role !== 'SUPER_ADMIN') {
      throw new UnauthorizedException('مدرسه مربوطه در وضعیت غیرفعال قرار دارد');
    }

    const { passwordHash, refreshTokenHash, ...result } = user;
    return result;
  }
}
