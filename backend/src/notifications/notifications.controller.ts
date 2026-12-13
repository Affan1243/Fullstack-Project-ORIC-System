import { Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { User } from '../users/entities/user.entity';
import { NotificationsService } from './notifications.service';
import { NotificationPageDto } from './dto/notification-page.dto';

@ApiTags('Notifications')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List your notifications' })
  @ApiOkResponse({ type: NotificationPageDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  list(@CurrentUser() user: User, @Query() query: PaginationDto) {
    return this.notifications.list(user.id, query);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Count your unread notifications' })
  @ApiOkResponse({ schema: { example: { data: { count: 2 } } } })
  async unread(@CurrentUser() user: User) {
    return { count: await this.notifications.count(user.id) };
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all of your notifications as read' })
  @ApiOkResponse({ schema: { example: { data: { updated: 2 } } } })
  markAll(@CurrentUser() user: User) {
    return this.notifications.markRead(user.id);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark one notification as read' })
  @ApiOkResponse({ schema: { example: { data: { updated: 1 } } } })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  markOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.notifications.markRead(user.id, id);
  }
}
