import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateChatRequestDto } from './dto/create-chat-request.dto';
import { RespondChatRequestDto, ChatResponseStatus } from './dto/respond-chat-request.dto';
import { SendChatMessageDto } from './dto/send-message.dto';
import { QueryChatRequestsDto } from './dto/query-chat-requests.dto';
import { ChatRequestStatus, Role } from '@prisma/client';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns list of eligible staff (Counselors & Teachers) in current user's school
   */
  async getTargetStaff(currentUser: any) {
    if (!currentUser.schoolId) {
      return [];
    }

    const staffUsers = await this.prisma.user.findMany({
      where: {
        schoolId: currentUser.schoolId,
        role: { in: [Role.COUNSELOR, Role.TEACHER] },
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        role: true,
        counselorProfile: {
          select: {
            specialization: true,
            roomNumber: true,
          },
        },
        teacherProfile: {
          select: {
            specialization: true,
          },
        },
      },
      orderBy: [{ role: 'asc' }, { lastName: 'asc' }],
    });

    return staffUsers.map((u) => ({
      id: u.id,
      fullName: `${u.firstName} ${u.lastName}`,
      role: u.role,
      specialization:
        u.counselorProfile?.specialization ||
        u.teacherProfile?.specialization ||
        (u.role === Role.COUNSELOR ? 'مشاور تحصیلی' : 'دبیر آموزشی'),
      roomNumber: u.counselorProfile?.roomNumber,
    }));
  }

  /**
   * Submit a new chat consultation request (by Student or Parent)
   */
  async createRequest(currentUser: any, dto: CreateChatRequestDto) {
    if (!currentUser.schoolId) {
      throw new BadRequestException('کاربر فاقد شناسه مدرسه معتبر است');
    }

    // Verify receiver exists in same school and is COUNSELOR or TEACHER
    const receiver = await this.prisma.user.findFirst({
      where: {
        id: dto.receiverId,
        schoolId: currentUser.schoolId,
        role: { in: [Role.COUNSELOR, Role.TEACHER] },
        isActive: true,
      },
    });

    if (!receiver) {
      throw new NotFoundException('مشاور یا دبیر مورد نظر در این مدرسه یافت نشد');
    }

    // Check for existing pending request with same receiver and subject
    const existingPending = await this.prisma.chatRequest.findFirst({
      where: {
        senderId: currentUser.id,
        receiverId: dto.receiverId,
        status: ChatRequestStatus.PENDING,
      },
    });

    if (existingPending) {
      throw new BadRequestException('شما یک درخواست در انتظار پاسخ با این فرد دارید');
    }

    const request = await this.prisma.chatRequest.create({
      data: {
        schoolId: currentUser.schoolId,
        senderId: currentUser.id,
        receiverId: dto.receiverId,
        subject: dto.subject,
        message: dto.message || null,
        status: ChatRequestStatus.PENDING,
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        receiver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    // Notify receiver
    try {
      await this.prisma.notification.create({
        data: {
          userId: receiver.id,
          schoolId: currentUser.schoolId,
          type: 'GENERAL',
          title: 'درخواست گفتگوی جدید',
          message: `${currentUser.firstName} ${currentUser.lastName} درخواست گفتگو با موضوع «${dto.subject}» ثبت کرده است.`,
          metadata: {
            requestId: request.id,
            senderId: currentUser.id,
          },
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to create notification for chat request: ${err}`);
    }

    return request;
  }

  /**
   * List requests for current user (incoming for counselor/teacher, outgoing for student/parent)
   */
  async getMyRequests(currentUser: any, query: QueryChatRequestsDto) {
    const where: any = {
      schoolId: currentUser.schoolId,
    };

    if (currentUser.role === Role.COUNSELOR || currentUser.role === Role.TEACHER) {
      where.receiverId = currentUser.id;
    } else if (currentUser.role === Role.STUDENT || currentUser.role === Role.PARENT) {
      where.senderId = currentUser.id;
    }

    if (query.status) {
      where.status = query.status;
    }

    return await this.prisma.chatRequest.findMany({
      where,
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        receiver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        chatSession: {
          select: {
            id: true,
            isActive: true,
            lastMessageAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Accept or Reject a chat request (by Counselor or Teacher)
   */
  async respondToRequest(currentUser: any, requestId: string, dto: RespondChatRequestDto) {
    const request = await this.prisma.chatRequest.findUnique({
      where: { id: requestId },
      include: {
        sender: true,
        receiver: true,
        chatSession: true,
      },
    });

    if (!request) {
      throw new NotFoundException('درخواست گفتگو یافت نشد');
    }

    if (request.receiverId !== currentUser.id) {
      throw new ForbiddenException('شما مجاز به پاسخگویی به این درخواست نیستید');
    }

    if (request.status !== ChatRequestStatus.PENDING) {
      throw new BadRequestException('این درخواست قبلاً تعیین وضعیت شده است');
    }

    const nextStatus =
      dto.status === ChatResponseStatus.ACCEPTED
        ? ChatRequestStatus.ACCEPTED
        : ChatRequestStatus.REJECTED;

    const updated = await this.prisma.chatRequest.update({
      where: { id: requestId },
      data: {
        status: nextStatus,
        responseNote: dto.responseNote || null,
      },
      include: {
        sender: {
          select: { id: true, firstName: true, lastName: true, role: true },
        },
        receiver: {
          select: { id: true, firstName: true, lastName: true, role: true },
        },
      },
    });

    let session: any = null;

    if (nextStatus === ChatRequestStatus.ACCEPTED) {
      // Create chat session
      session = await this.prisma.chatSession.create({
        data: {
          schoolId: request.schoolId,
          requestId: request.id,
          participantOneId: request.senderId,
          participantTwoId: request.receiverId,
          title: request.subject,
          isActive: true,
        },
      });

      // If initial message existed, insert it as the first message
      if (request.message) {
        await this.prisma.chatMessage.create({
          data: {
            sessionId: session.id,
            senderId: request.senderId,
            content: request.message,
          },
        });
      }

      // Notify sender
      try {
        await this.prisma.notification.create({
          data: {
            userId: request.senderId,
            schoolId: request.schoolId,
            type: 'GENERAL',
            title: 'درخواست گفتگوی شما پذیرفته شد',
            message: `${currentUser.firstName} ${currentUser.lastName} درخواست گفتگوی «${request.subject}» را پذیرفت. اکنون می‌توانید پیام ارسال نمایید.`,
            metadata: {
              requestId: request.id,
              sessionId: session.id,
            },
          },
        });
      } catch (err) {
        this.logger.warn(`Failed to create notification: ${err}`);
      }
    } else {
      // Rejection notification
      try {
        await this.prisma.notification.create({
          data: {
            userId: request.senderId,
            schoolId: request.schoolId,
            type: 'GENERAL',
            title: 'پاسخ به درخواست گفتگو',
            message: `${currentUser.firstName} ${currentUser.lastName} درخواست گفتگوی «${request.subject}» را رد کرد.${
              dto.responseNote ? ` توضیح: ${dto.responseNote}` : ''
            }`,
            metadata: { requestId: request.id },
          },
        });
      } catch (err) {
        this.logger.warn(`Failed to create notification: ${err}`);
      }
    }

    return {
      request: updated,
      session,
    };
  }

  /**
   * Get all chat sessions of current user
   */
  async getMySessions(currentUser: any) {
    const sessions = await this.prisma.chatSession.findMany({
      where: {
        schoolId: currentUser.schoolId,
        OR: [
          { participantOneId: currentUser.id },
          { participantTwoId: currentUser.id },
        ],
      },
      include: {
        participantOne: {
          select: { id: true, firstName: true, lastName: true, role: true },
        },
        participantTwo: {
          select: { id: true, firstName: true, lastName: true, role: true },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            content: true,
            createdAt: true,
            senderId: true,
            isRead: true,
          },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    return sessions.map((s) => {
      const otherParticipant =
        s.participantOneId === currentUser.id ? s.participantTwo : s.participantOne;
      const lastMsg = s.messages[0] || null;

      return {
        id: s.id,
        title: s.title || `گفتگو با ${otherParticipant.firstName} ${otherParticipant.lastName}`,
        isActive: s.isActive,
        lastMessageAt: s.lastMessageAt,
        createdAt: s.createdAt,
        otherParticipant,
        lastMessage: lastMsg,
      };
    });
  }

  /**
   * Get all messages for a specific session and mark unread messages as read
   */
  async getSessionMessages(currentUser: any, sessionId: string) {
    const session = await this.prisma.chatSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('اتاق گفتگو یافت نشد');
    }

    if (
      session.participantOneId !== currentUser.id &&
      session.participantTwoId !== currentUser.id
    ) {
      throw new ForbiddenException('شما دسترسی به این اتاق گفتگو ندارید');
    }

    // Mark unread messages sent by the other participant as read
    await this.prisma.chatMessage.updateMany({
      where: {
        sessionId,
        senderId: { not: currentUser.id },
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return await this.prisma.chatMessage.findMany({
      where: { sessionId },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Send a message in an active session
   */
  async sendMessage(currentUser: any, sessionId: string, dto: SendChatMessageDto) {
    const session = await this.prisma.chatSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('اتاق گفتگو یافت نشد');
    }

    if (
      session.participantOneId !== currentUser.id &&
      session.participantTwoId !== currentUser.id
    ) {
      throw new ForbiddenException('شما دسترسی به این اتاق گفتگو ندارید');
    }

    if (!session.isActive) {
      throw new BadRequestException('این گفتگو بسته یا غیرفعال شده است');
    }

    const message = await this.prisma.chatMessage.create({
      data: {
        sessionId,
        senderId: currentUser.id,
        content: dto.content,
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    await this.prisma.chatSession.update({
      where: { id: sessionId },
      data: { lastMessageAt: new Date() },
    });

    return message;
  }
}
