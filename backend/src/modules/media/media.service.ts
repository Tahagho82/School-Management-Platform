import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  STORAGE_SERVICE,
  StorageService,
} from './storage/storage.interface';
import { UploadMediaDto } from './dto/upload-media.dto';
import {
  MediaType,
  MediaAttachmentPurpose,
  Role,
  ExamStatus,
  ExamAttemptStatus,
  ExamResultStatus,
} from '@prisma/client';

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storageService: StorageService,
  ) {}

  private isValidImageMagicNumber(buffer: Buffer, mimeType: string): boolean {
    if (!buffer || buffer.length < 4) {
      return false;
    }

    // JPEG: FF D8 FF
    if (mimeType === 'image/jpeg') {
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }

    // PNG: 89 50 4E 47
    if (mimeType === 'image/png') {
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    }

    // GIF: 47 49 46 38 ('GIF8')
    if (mimeType === 'image/gif') {
      return (
        buffer[0] === 0x47 &&
        buffer[1] === 0x49 &&
        buffer[2] === 0x46 &&
        buffer[3] === 0x38
      );
    }

    // WEBP: RIFF (bytes 0..3) ... WEBP (bytes 8..11)
    if (mimeType === 'image/webp') {
      if (buffer.length < 12) return false;
      const isRiff = buffer.subarray(0, 4).toString('ascii') === 'RIFF';
      const isWebp = buffer.subarray(8, 12).toString('ascii') === 'WEBP';
      return isRiff && isWebp;
    }

    return false;
  }

  async uploadMedia(user: any, file: Express.Multer.File, dto: UploadMediaDto) {
    if (!file || !file.buffer) {
      throw new BadRequestException('هیچ فایلی برای بارگذاری ارسال نشده است');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        'نوع فایل مجاز نیست. فقط تصاویر با فرمت JPG، PNG، WEBP و GIF مجاز هستند.',
      );
    }

    const maxMb = process.env.MEDIA_MAX_SIZE_MB
      ? Number(process.env.MEDIA_MAX_SIZE_MB)
      : 5;
    const maxSizeBytes = maxMb * 1024 * 1024;

    if (file.size > maxSizeBytes || file.buffer.length > maxSizeBytes) {
      throw new BadRequestException(
        `حجم فایل بیش از حد مجاز است (حداکثر ${maxMb} مگابایت).`,
      );
    }

    // Verify binary magic numbers
    if (!this.isValidImageMagicNumber(file.buffer, file.mimetype)) {
      throw new BadRequestException(
        'محتوای فایل نامعتبر است (امضای باینری تصویر با نوع فایل همخوانی ندارد)',
      );
    }

    // Role validation: prevent STUDENT from uploading teacher feedback or attaching to questions/options
    if (user.role === Role.STUDENT) {
      if (dto.purpose === MediaAttachmentPurpose.TEACHER_FEEDBACK) {
        throw new ForbiddenException('دانش‌آموز مجاز به ثبت بازخورد معلم نیست');
      }
      if (dto.questionId || dto.questionOptionId) {
        throw new ForbiddenException(
          'دانش‌آموز اجازه افزودن تصویر به سوالات یا گزینه‌ها را ندارد',
        );
      }
    }

    // Question / QuestionOption existence and school boundary verification
    if (dto.questionId) {
      const q = await this.prisma.question.findUnique({
        where: { id: dto.questionId },
      });
      if (!q) {
        throw new NotFoundException('سوال مورد نظر یافت نشد');
      }
      if (
        user.role !== Role.SUPER_ADMIN &&
        q.schoolId &&
        user.schoolId &&
        q.schoolId !== user.schoolId
      ) {
        throw new ForbiddenException('دسترسی به سوالات سایر مدارس غیرمجاز است');
      }
    }

    if (dto.questionOptionId) {
      const opt = await this.prisma.questionOption.findUnique({
        where: { id: dto.questionOptionId },
        include: { question: true },
      });
      if (!opt) {
        throw new NotFoundException('گزینه مورد نظر یافت نشد');
      }
      if (
        user.role !== Role.SUPER_ADMIN &&
        opt.question.schoolId &&
        user.schoolId &&
        opt.question.schoolId !== user.schoolId
      ) {
        throw new ForbiddenException('دسترسی به گزینه‌های سایر مدارس غیرمجاز است');
      }
    }

    // Specific validation if purpose is STUDENT_ANSWER
    let studentAnswerId = dto.studentAnswerId;
    if (dto.purpose === MediaAttachmentPurpose.STUDENT_ANSWER) {
      if (user.role !== Role.STUDENT) {
        throw new ForbiddenException('فقط دانش‌آموز مجاز به بارگذاری پاسخ است');
      }

      if (dto.examAttemptId) {
        const attempt = await this.prisma.examAttempt.findUnique({
          where: { id: dto.examAttemptId },
          include: { exam: true },
        });

        if (!attempt) {
          throw new NotFoundException('جلسه آزمون مورد نظر یافت نشد');
        }

        const studentProfileId = user.studentProfile?.id;
        if (attempt.studentId !== studentProfileId) {
          throw new ForbiddenException('این جلسه آزمون متعلق به شما نیست');
        }

        if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) {
          throw new ForbiddenException(
            'مهلت آزمون به پایان رسیده یا آزمون ثبت نهایی شده است. امکان ارسال پاسخ جدید وجود ندارد.',
          );
        }

        // Check time deadline
        const elapsedMinutes =
          (Date.now() - new Date(attempt.startedAt).getTime()) / (1000 * 60);
        if (elapsedMinutes > attempt.exam.durationMinutes + 2) {
          throw new ForbiddenException(
            'مهلت زمانی آزمون به پایان رسیده است. ارسال تصویر پاسخ مجاز نیست.',
          );
        }

        if (dto.examQuestionId) {
          // Upsert student answer record
          const answer = await this.prisma.studentAnswer.upsert({
            where: {
              attemptId_examQuestionId: {
                attemptId: dto.examAttemptId,
                examQuestionId: dto.examQuestionId,
              },
            },
            create: {
              attemptId: dto.examAttemptId,
              examQuestionId: dto.examQuestionId,
              selectedOptionIds: [],
            },
            update: {
              updatedAt: new Date(),
            },
          });
          studentAnswerId = answer.id;
        }
      }
    }

    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const schoolDir = user.schoolId ? `schools/${user.schoolId}` : 'general';
    const subDirectory = `${schoolDir}/${year}/${month}`;

    const saved = await this.storageService.saveFile(file, subDirectory);

    // Create DB Media record
    const media = await this.prisma.media.create({
      data: {
        schoolId: user.schoolId || null,
        fileName: saved.fileName,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: saved.size,
        storageKey: saved.storageKey,
        url: '', // will update below
        uploadedById: user.id,
        mediaType: MediaType.IMAGE,
      },
    });

    const finalUrl = `/api/media/${media.id}`;
    const updatedMedia = await this.prisma.media.update({
      where: { id: media.id },
      data: { url: finalUrl },
    });

    // Create attachment if purpose or targets provided
    let attachment: any = null;
    if (
      dto.purpose ||
      dto.questionId ||
      dto.questionOptionId ||
      studentAnswerId
    ) {
      attachment = await this.prisma.mediaAttachment.create({
        data: {
          mediaId: media.id,
          purpose: dto.purpose || MediaAttachmentPurpose.QUESTION_BODY,
          order: dto.order ?? 0,
          questionId: dto.questionId || null,
          questionOptionId: dto.questionOptionId || null,
          studentAnswerId: studentAnswerId || null,
        },
      });
    }

    return {
      success: true,
      media: updatedMedia,
      attachment,
    };
  }

  async getMedia(id: string, currentUser: any) {
    const media = await this.prisma.media.findUnique({
      where: { id },
      include: {
        attachments: {
          include: {
            question: true,
            questionOption: true,
            studentAnswer: {
              include: {
                attempt: {
                  include: {
                    exam: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!media || media.isDeleted) {
      throw new NotFoundException('فایل مورد نظر یافت نشد');
    }

    // School boundary isolation
    if (
      currentUser.role !== Role.SUPER_ADMIN &&
      media.schoolId &&
      currentUser.schoolId &&
      media.schoolId !== currentUser.schoolId
    ) {
      throw new ForbiddenException('دسترسی به فایل‌های مدرسه دیگر غیرمجاز است');
    }

    // Role-specific authorization checks
    for (const att of media.attachments) {
      // 1. Student answer privacy
      if (att.purpose === MediaAttachmentPurpose.STUDENT_ANSWER) {
        if (currentUser.role === Role.STUDENT) {
          if (media.uploadedById !== currentUser.id) {
            throw new ForbiddenException(
              'دسترسی به تصویر پاسخ سایر دانش‌آموزان غیرمجاز است',
            );
          }
        }
      }

      // 2. Question explanation leak prevention
      if (att.purpose === MediaAttachmentPurpose.QUESTION_EXPLANATION) {
        if (currentUser.role === Role.STUDENT) {
          const studentProfileId = currentUser.studentProfile?.id;
          if (!studentProfileId) {
            throw new ForbiddenException(
              'دسترسی به تصویر پاسخ‌نامه تشریحی غیرمجاز است',
            );
          }

          if (att.questionId) {
            const examQuestions = await this.prisma.examQuestion.findMany({
              where: { questionId: att.questionId },
              include: {
                exam: {
                  include: {
                    attempts: {
                      where: { studentId: studentProfileId },
                    },
                    results: {
                      where: { studentId: studentProfileId },
                    },
                  },
                },
              },
            });

            for (const eq of examQuestions) {
              const attempt = eq.exam.attempts[0];
              const result = eq.exam.results[0];

              // Block if attempt is currently in progress
              if (attempt && attempt.status === ExamAttemptStatus.IN_PROGRESS) {
                throw new ForbiddenException(
                  'آزمون در حال برگزاری است. دسترسی به تصویر پاسخ‌نامه تشریحی غیرمجاز است',
                );
              }

              // Check if results are released for student
              const isReleased =
                result?.status === ExamResultStatus.FINALIZED ||
                (attempt &&
                  (attempt.status === ExamAttemptStatus.GRADED ||
                    (attempt.status === ExamAttemptStatus.SUBMITTED &&
                      eq.exam.showResultsImmediately)));

              if (!isReleased) {
                throw new ForbiddenException(
                  'دسترسی به تصویر پاسخ‌نامه تشریحی تا پیش از انتشار کارنامه غیرمجاز است',
                );
              }
            }
          }
        }
      }
    }

    const filePath = this.storageService.getFilePath(media.storageKey);
    const exists = await this.storageService.fileExists(media.storageKey);
    if (!exists) {
      throw new NotFoundException('فایل فیزیکی در سرور یافت نشد');
    }

    return {
      media,
      filePath,
    };
  }

  async deleteMedia(id: string, currentUser: any) {
    const media = await this.prisma.media.findUnique({
      where: { id },
      include: {
        attachments: {
          include: {
            questionOption: true,
            studentAnswer: {
              include: {
                attempt: true,
              },
            },
          },
        },
      },
    });

    if (!media || media.isDeleted) {
      throw new NotFoundException('فایل مورد نظر یافت نشد');
    }

    // Permission check
    const isSuperAdmin = currentUser.role === Role.SUPER_ADMIN;
    const isSchoolAdmin =
      currentUser.role === Role.SCHOOL_ADMIN &&
      currentUser.schoolId === media.schoolId;
    const isOwner = media.uploadedById === currentUser.id;

    if (!isSuperAdmin && !isSchoolAdmin && !isOwner) {
      throw new ForbiddenException('شما اجازه حذف این فایل را ندارید');
    }

    // Published exam protection: check if media is attached to a question or option in an active/published exam
    const questionIds: string[] = [];
    for (const att of media.attachments) {
      if (att.questionId) {
        questionIds.push(att.questionId);
      }
      if (att.questionOption?.questionId) {
        questionIds.push(att.questionOption.questionId);
      }
    }

    if (questionIds.length > 0) {
      const publishedExamQuestion = await this.prisma.examQuestion.findFirst({
        where: {
          questionId: { in: questionIds },
          exam: {
            OR: [
              {
                status: {
                  in: [
                    ExamStatus.SCHEDULED,
                    ExamStatus.ACTIVE,
                    ExamStatus.COMPLETED,
                  ],
                },
              },
              { isPublished: true },
            ],
          },
        },
        include: { exam: true },
      });

      if (publishedExamQuestion) {
        throw new ForbiddenException(
          'این تصویر به یک آزمون منتشر شده یا فعال متصل است و امکان حذف آن وجود ندارد',
        );
      }
    }

    // If attached to a submitted exam or completed student answer, soft-delete to preserve audit trail
    const hasSubmittedUsage = media.attachments.some(
      (att) =>
        att.studentAnswer?.attempt?.status === ExamAttemptStatus.SUBMITTED ||
        att.studentAnswer?.attempt?.status === ExamAttemptStatus.GRADED ||
        att.studentAnswer?.attempt?.status === ExamAttemptStatus.AUTO_SUBMITTED,
    );

    if (hasSubmittedUsage) {
      await this.prisma.media.update({
        where: { id },
        data: { isDeleted: true },
      });
      return { success: true, message: 'فایل بایگانی شد (حذف نرم)' };
    }

    // Otherwise, delete attachments, file, and DB record
    await this.prisma.mediaAttachment.deleteMany({
      where: { mediaId: id },
    });

    await this.prisma.media.delete({
      where: { id },
    });

    await this.storageService.deleteFile(media.storageKey);

    return { success: true, message: 'فایل با موفقیت حذف شد' };
  }

  async attachMedia(data: {
    mediaId: string;
    purpose: MediaAttachmentPurpose;
    order?: number;
    questionId?: string;
    questionOptionId?: string;
    studentAnswerId?: string;
  }) {
    return this.prisma.mediaAttachment.create({
      data: {
        mediaId: data.mediaId,
        purpose: data.purpose,
        order: data.order ?? 0,
        questionId: data.questionId || null,
        questionOptionId: data.questionOptionId || null,
        studentAnswerId: data.studentAnswerId || null,
      },
    });
  }

  async removeAttachment(attachmentId: string) {
    return this.prisma.mediaAttachment.delete({
      where: { id: attachmentId },
    });
  }

  async cleanupOrphanMedia(olderThanHours = 24, currentUser?: any) {
    const hours = Number(olderThanHours) > 0 ? Number(olderThanHours) : 24;
    const cutoffDate = new Date(Date.now() - hours * 60 * 60 * 1000);

    const whereClause: any = {
      createdAt: { lte: cutoffDate },
      isDeleted: false,
      attachments: { none: {} },
    };

    if (currentUser?.role === Role.SCHOOL_ADMIN && currentUser?.schoolId) {
      whereClause.schoolId = currentUser.schoolId;
    }

    const orphanMediaList = await this.prisma.media.findMany({
      where: whereClause,
    });

    let deletedCount = 0;
    for (const item of orphanMediaList) {
      try {
        await this.storageService.deleteFile(item.storageKey);
      } catch (err) {
        this.logger.warn(
          `Could not delete storage file for orphan media ${item.id}: ${err.message}`,
        );
      }
      await this.prisma.media.delete({
        where: { id: item.id },
      });
      deletedCount++;
    }

    this.logger.log(
      `Cleaned up ${deletedCount} orphan media items older than ${hours} hours`,
    );

    return {
      success: true,
      deletedCount,
      message: `تعداد ${deletedCount} فایل بی‌استفاده پاکسازی شد`,
    };
  }
}
