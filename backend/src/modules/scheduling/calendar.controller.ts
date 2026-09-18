import { Controller, Get, Query } from '@nestjs/common';
import { SchedulingService } from './scheduling.service';
import { QueryCalendarDto } from './dto/query-calendar.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('calendar')
export class CalendarController {
  constructor(private readonly schedulingService: SchedulingService) {}

  @Get()
  getCalendar(@Query() query: QueryCalendarDto, @CurrentUser() user: any) {
    return this.schedulingService.getCalendarEvents(query, user);
  }
}
