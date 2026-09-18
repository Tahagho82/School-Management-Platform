import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ParentsService } from './parents.service';
import { CreateParentDto } from './dto/create-parent.dto';
import { LinkParentDto } from './dto/link-parent.dto';
import { QueryParentsDto } from './dto/query-parents.dto';
import { QueryChildRecordsDto } from './dto/query-child-records.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('parents')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ParentsController {
  constructor(private readonly parentsService: ParentsService) {}

  // ===========================================================================
  // PARENT PORTAL APIS (ROLE: PARENT ONLY)
  // ===========================================================================

  /**
   * GET /api/parents/me
   * Fetches current parent's profile and linked children
   */
  @Get('me')
  @Roles(Role.PARENT)
  async getMe(@CurrentUser() currentUser: any) {
    return await this.parentsService.getMe(currentUser.id);
  }

  /**
   * GET /api/parents/me/children
   * Returns list of children linked to current parent
   */
  @Get('me/children')
  @Roles(Role.PARENT)
  async getChildren(@CurrentUser() currentUser: any) {
    return await this.parentsService.getChildren(currentUser.id);
  }

  /**
   * GET /api/parents/me/children/:studentId/overview
   * Educational overview of a linked child
   */
  @Get('me/children/:studentId/overview')
  @Roles(Role.PARENT)
  async getChildOverview(
    @CurrentUser() currentUser: any,
    @Param('studentId') studentId: string,
  ) {
    return await this.parentsService.getChildOverview(currentUser.id, studentId);
  }

  /**
   * GET /api/parents/me/children/:studentId/study-plan
   * Read-only active study plan and daily schedule of linked child
   */
  @Get('me/children/:studentId/study-plan')
  @Roles(Role.PARENT)
  async getChildStudyPlan(
    @CurrentUser() currentUser: any,
    @Param('studentId') studentId: string,
  ) {
    return await this.parentsService.getChildStudyPlan(currentUser.id, studentId);
  }

  /**
   * GET /api/parents/me/children/:studentId/work-reports
   * Read-only paginated work reports of linked child
   */
  @Get('me/children/:studentId/work-reports')
  @Roles(Role.PARENT)
  async getChildWorkReports(
    @CurrentUser() currentUser: any,
    @Param('studentId') studentId: string,
    @Query() query: QueryChildRecordsDto,
  ) {
    return await this.parentsService.getChildWorkReports(currentUser.id, studentId, query);
  }

  /**
   * GET /api/parents/me/children/:studentId/assignments
   * Read-only assignments and submission status of linked child
   */
  @Get('me/children/:studentId/assignments')
  @Roles(Role.PARENT)
  async getChildAssignments(
    @CurrentUser() currentUser: any,
    @Param('studentId') studentId: string,
    @Query() query: QueryChildRecordsDto,
  ) {
    return await this.parentsService.getChildAssignments(currentUser.id, studentId, query);
  }

  /**
   * GET /api/parents/me/children/:studentId/exams
   * Read-only scheduled and completed exams of linked child
   */
  @Get('me/children/:studentId/exams')
  @Roles(Role.PARENT)
  async getChildExams(
    @CurrentUser() currentUser: any,
    @Param('studentId') studentId: string,
  ) {
    return await this.parentsService.getChildExams(currentUser.id, studentId);
  }

  /**
   * GET /api/parents/me/children/:studentId/results
   * Read-only exam scores and pass/fail results of linked child
   */
  @Get('me/children/:studentId/results')
  @Roles(Role.PARENT)
  async getChildResults(
    @CurrentUser() currentUser: any,
    @Param('studentId') studentId: string,
  ) {
    return await this.parentsService.getChildResults(currentUser.id, studentId);
  }

  /**
   * GET /api/parents/me/children/:studentId/analytics
   * Phase 9.3 educational analytics for linked child
   */
  @Get('me/children/:studentId/analytics')
  @Roles(Role.PARENT)
  async getChildAnalytics(
    @CurrentUser() currentUser: any,
    @Param('studentId') studentId: string,
  ) {
    return await this.parentsService.getChildAnalytics(currentUser.id, studentId);
  }

  // ===========================================================================
  // PARENT MANAGEMENT (SCHOOL ADMIN & SUPER ADMIN)
  // ===========================================================================

  /**
   * GET /api/parents
   * List parents within scope
   */
  @Get()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL)
  async listParents(
    @CurrentUser() currentUser: any,
    @Query() query: QueryParentsDto,
  ) {
    return await this.parentsService.listParents(currentUser, query);
  }

  /**
   * POST /api/parents
   * Create a new parent user and link to student
   */
  @Post()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async createParent(
    @CurrentUser() currentUser: any,
    @Body() dto: CreateParentDto,
  ) {
    return await this.parentsService.createParent(dto, currentUser);
  }

  /**
   * POST /api/parents/:id/link
   * Link parent to a student
   */
  @Post(':id/link')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async linkParentToStudent(
    @Param('id') parentId: string,
    @Body() dto: LinkParentDto,
    @CurrentUser() currentUser: any,
  ) {
    return await this.parentsService.linkParentToStudent(parentId, dto, currentUser);
  }

  /**
   * POST /api/parents/:id/unlink
   * Unlink parent from a student
   */
  @Post(':id/unlink')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async unlinkParentFromStudent(
    @Param('id') parentId: string,
    @Body('studentId') studentId: string,
    @CurrentUser() currentUser: any,
  ) {
    return await this.parentsService.unlinkParentFromStudent(parentId, studentId, currentUser);
  }

  /**
   * PATCH /api/parents/:id/status
   * Activate or deactivate parent account
   */
  @Patch(':id/status')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async updateParentStatus(
    @Param('id') parentId: string,
    @Body('isActive') isActive: boolean,
    @CurrentUser() currentUser: any,
  ) {
    return await this.parentsService.updateParentStatus(parentId, isActive, currentUser);
  }
}
