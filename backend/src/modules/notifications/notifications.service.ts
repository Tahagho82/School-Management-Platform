import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationType } from '@prisma/client';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';

export interface CreateNotificationParams {
  userId: string;
  schoolId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves paginated notifications strictly for the authenticated user.
   * Cross-user notification queries are structurally impossible here.
   */
  async getUserNotifications(userId: string, query: QueryNotificationsDto) {
    const { isPaginated, skip, limit, page } = parsePagination(query);

    const where: any = {
      userId,
    };

    if (query.unreadOnly) {
      where.isRead = false;
    }

    const [total, items, unreadCount] = await Promise.all([
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        skip,
        take: isPaginated ? limit : undefined,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    const paginated = paginateResponse(items, total, page, limit, isPaginated);

    return {
      ...paginated,
      unreadCount,
    };
  }

  /**
   * Marks a single notification as read, enforcing strict ownership by userId.
   */
  async markAsRead(notificationId: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new NotFoundException('اعلان مورد نظر یافت نشد');
    }

    if (notification.userId !== userId) {
      throw new ForbiddenException('شما اجازه تغییر وضعیت این اعلان را ندارید');
    }

    if (notification.isRead) {
      return notification;
    }

    return await this.prisma.notification.update({
      where: { id: notificationId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  /**
   * Marks all unread notifications of the current user as read.
   */
  async markAllAsRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return {
      success: true,
      count: result.count,
      message: `${result.count} اعلان به عنوان خوانده شده علامت‌گذاری شد`,
    };
  }

  /**
   * Internal dispatcher to create a single notification.
   */
  async createNotification(params: CreateNotificationParams) {
    try {
      return await this.prisma.notification.create({
        data: {
          userId: params.userId,
          schoolId: params.schoolId || null,
          type: params.type,
          title: params.title,
          message: params.message,
          metadata: params.metadata || undefined,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to create notification for user ${params.userId}: ${err.message}`);
      return null;
    }
  }

  /**
   * High-level event dispatcher: sends a notification to the student AND all linked parents.
   */
  async notifyStudentAndParents(
    studentProfileId: string,
    event: {
      schoolId?: string | null;
      type: NotificationType;
      title: string;
      message: string;
      metadata?: Record<string, any>;
    },
  ) {
    try {
      const student = await this.prisma.studentProfile.findUnique({
        where: { id: studentProfileId },
        include: {
          user: { select: { id: true, schoolId: true } },
          parents: {
            include: {
              parent: {
                include: {
                  user: { select: { id: true, schoolId: true, isActive: true } },
                },
              },
            },
          },
        },
      });

      if (!student) {
        return { studentNotified: false, parentsNotifiedCount: 0 };
      }

      const schoolId = event.schoolId || student.schoolId || student.user.schoolId;

      // 1. Notify student
      await this.createNotification({
        userId: student.userId,
        schoolId,
        type: event.type,
        title: event.title,
        message: event.message,
        metadata: event.metadata,
      });

      // 2. Notify all active linked parents
      let parentsNotifiedCount = 0;
      for (const link of student.parents) {
        const parentUser = link.parent?.user;
        if (parentUser && parentUser.isActive) {
          await this.createNotification({
            userId: parentUser.id,
            schoolId: parentUser.schoolId || schoolId,
            type: event.type,
            title: event.title,
            message: event.message,
            metadata: {
              ...event.metadata,
              childStudentId: student.id,
            },
          });
          parentsNotifiedCount++;
        }
      }

      return {
        studentNotified: true,
        parentsNotifiedCount,
      };
    } catch (err) {
      this.logger.error(`Error notifying student and parents for ${studentProfileId}: ${err.message}`);
      return { studentNotified: false, parentsNotifiedCount: 0 };
    }
  }
}
