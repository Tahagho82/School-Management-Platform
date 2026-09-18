import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ExamsService } from './exams.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { CreateExamDto } from './dto/create-exam.dto';
import { UpdateExamDto } from './dto/update-exam.dto';
import { AddQuestionsToExamDto } from './dto/add-questions-to-exam.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import { GradeAttemptDto } from './dto/grade-attempt.dto';
import { BulkActionDto } from '../../common/dto/bulk-action.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('exams')
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  // ==========================================
  // QUESTION BANK
  // ==========================================

  @Post('questions')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  createQuestion(@Body() dto: CreateQuestionDto, @CurrentUser() user: any) {
    return this.examsService.createQuestion(dto, user);
  }

  @Get('questions')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  findAllQuestions(
    @Query('courseId') courseId?: string,
    @Query('difficulty') difficulty?: any,
    @Query('type') type?: any,
    @Query('search') search?: string,
    @Query('schoolId') schoolId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @CurrentUser() user?: any,
  ) {
    return this.examsService.findAllQuestions(
      { courseId, difficulty, type, search, schoolId, page, limit, sortBy, sortOrder },
      user,
    );
  }

  @Get('questions/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  findOneQuestion(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.findOneQuestion(id, user);
  }

  @Patch('questions/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  updateQuestion(
    @Param('id') id: string,
    @Body() dto: UpdateQuestionDto,
    @CurrentUser() user: any,
  ) {
    return this.examsService.updateQuestion(id, dto, user);
  }

  @Delete('questions/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  deleteQuestion(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.deleteQuestion(id, user);
  }

  // ==========================================
  // EXAM CRUD & ACTIONS
  // ==========================================

  @Post()
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  createExam(@Body() dto: CreateExamDto, @CurrentUser() user: any) {
    return this.examsService.createExam(dto, user);
  }

  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  bulkDeleteExams(@Body() dto: BulkActionDto, @CurrentUser() user: any) {
    return this.examsService.bulkDeleteExams(dto.ids, user);
  }

  @Get()
  findAllExams(@Query() query: any, @CurrentUser() user: any) {
    return this.examsService.findAllExams(query, user);
  }

  @Get(':id')
  findOneExam(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.findOneExam(id, user);
  }

  @Patch(':id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  updateExam(
    @Param('id') id: string,
    @Body() dto: UpdateExamDto,
    @CurrentUser() user: any,
  ) {
    return this.examsService.updateExam(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  deleteExam(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.deleteExam(id, user);
  }

  @Post(':id/questions')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  addQuestionsToExam(
    @Param('id') id: string,
    @Body() dto: AddQuestionsToExamDto,
    @CurrentUser() user: any,
  ) {
    return this.examsService.addQuestionsToExam(id, dto, user);
  }

  @Delete(':id/questions/:examQuestionId')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  removeQuestionFromExam(
    @Param('id') id: string,
    @Param('examQuestionId') examQuestionId: string,
    @CurrentUser() user: any,
  ) {
    return this.examsService.removeQuestionFromExam(id, examQuestionId, user);
  }

  @Patch(':id/publish')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  publishExam(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.publishExam(id, user);
  }

  @Patch(':id/publish-results')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  publishResults(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.publishResults(id, user);
  }

  @Patch(':id/cancel')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  cancelExam(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.cancelExam(id, user);
  }


  // ==========================================
  // STUDENT TAKING & ATTEMPTS
  // ==========================================

  @Post(':id/start')
  @Roles(Role.STUDENT)
  startAttempt(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.startAttempt(id, user);
  }

  @Post('attempts/:attemptId/answers')
  @Roles(Role.STUDENT)
  saveAnswer(
    @Param('attemptId') attemptId: string,
    @Body() dto: SubmitAnswerDto,
    @CurrentUser() user: any,
  ) {
    return this.examsService.saveAnswer(attemptId, dto, user);
  }

  @Post('attempts/:attemptId/submit')
  @Roles(Role.STUDENT)
  submitAttempt(@Param('attemptId') attemptId: string, @CurrentUser() user: any) {
    return this.examsService.submitAttempt(attemptId, user);
  }

  // ==========================================
  // GRADING (TEACHER)
  // ==========================================

  @Get(':id/grading')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  getSubmissionsForGrading(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.getSubmissionsForGrading(id, user);
  }

  @Post('attempts/:attemptId/grade')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  gradeAttempt(
    @Param('attemptId') attemptId: string,
    @Body() dto: GradeAttemptDto,
    @CurrentUser() user: any,
  ) {
    return this.examsService.gradeAttempt(attemptId, dto, user);
  }

  // ==========================================
  // RESULTS & REPORTS
  // ==========================================

  @Get(':id/results')
  @Roles(
    Role.TEACHER,
    Role.COUNSELOR,
    Role.SCHOOL_ADMIN,
    Role.SUPER_ADMIN,
    Role.VICE_PRINCIPAL,
  )
  getExamResults(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.getExamResults(id, user);
  }

  @Get(':id/my-result')
  @Roles(Role.STUDENT)
  getMyResult(@Param('id') id: string, @CurrentUser() user: any) {
    return this.examsService.getMyResult(id, user);
  }
}
