import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, ForbiddenException, HttpCode, HttpStatus } from '@nestjs/common';
import { AcademicYearsService } from './academic-years.service';
import { CreateAcademicYearDto } from './dto/create-academic-year.dto';
import { UpdateAcademicYearDto } from './dto/update-academic-year.dto';
import { CreateTermDto, UpdateTermDto } from './dto/create-term.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role, AcademicYearStatus } from '@prisma/client';

@Controller('academic-years')
export class AcademicYearsController {
  constructor(private readonly service: AcademicYearsService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  create(@Body() dto: CreateAcademicYearDto, @CurrentUser() user: any) {
    const schoolId = user.role === Role.SUPER_ADMIN ? (dto.schoolId || user.schoolId) : user.schoolId;
    if (!schoolId) {
      throw new ForbiddenException('شناسه مدرسه مشخص نشده است');
    }
    return this.service.createAcademicYear(dto, schoolId, user);
  }

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('status') status?: AcademicYearStatus,
    @Query('isCurrent') isCurrent?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @CurrentUser() user?: any,
  ) {
    const schoolId = user.role === Role.SUPER_ADMIN ? undefined : user.schoolId;
    const isCurrentBool = isCurrent !== undefined ? isCurrent === 'true' : undefined;
    return this.service.findAllAcademicYears(schoolId, {
      search,
      status,
      isCurrent: isCurrentBool,
      page,
      limit,
      sortBy,
      sortOrder,
    });
  }

  @Get('current')
  getCurrent(@CurrentUser() user: any) {
    return this.service.findCurrentAcademicYear(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.findOneAcademicYear(id, user);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateAcademicYearDto, @CurrentUser() user: any) {
    return this.service.updateAcademicYear(id, dto, user);
  }

  @Patch(':id/activate')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  activate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.activateAcademicYear(id, user);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.deleteAcademicYear(id, user);
  }

  // --- Terms ---
  @Post(':id/terms')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  createTerm(@Param('id') academicYearId: string, @Body() dto: CreateTermDto, @CurrentUser() user: any) {
    return this.service.createTerm(academicYearId, dto, user);
  }

  @Get(':id/terms')
  findAllTerms(@Param('id') academicYearId: string, @CurrentUser() user: any) {
    return this.service.findAllTerms(academicYearId, user);
  }

  @Patch(':id/terms/:termId')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  updateTerm(
    @Param('id') academicYearId: string,
    @Param('termId') termId: string,
    @Body() dto: UpdateTermDto,
    @CurrentUser() user: any,
  ) {
    return this.service.updateTerm(academicYearId, termId, dto, user);
  }

  @Delete(':id/terms/:termId')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  deleteTerm(
    @Param('id') academicYearId: string,
    @Param('termId') termId: string,
    @CurrentUser() user: any,
  ) {
    return this.service.deleteTerm(academicYearId, termId, user);
  }
}
