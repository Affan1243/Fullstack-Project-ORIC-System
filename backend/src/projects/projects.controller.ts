import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { AuthRequest } from '../auth/auth-request';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { User } from '../users/entities/user.entity';
import { ProjectFundingService } from './project-funding.service';
import { ProjectWorkService } from './project-work.service';
import { AddMemberDto } from './dto/add-member.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { CreateGrantDto } from './dto/create-grant.dto';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { MemberRoleDto } from './dto/member-role.dto';
import { ProjectQueryDto } from './dto/project-query.dto';
import { TaskQueryDto } from './dto/task-query.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ProjectsService } from './projects.service';

@ApiTags('Projects')
@ApiBearerAuth()
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiForbiddenResponse({ type: ErrorResponseDto })
@ApiNotFoundResponse({ type: ErrorResponseDto })
@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly projects: ProjectsService,
    private readonly funding: ProjectFundingService,
    private readonly work: ProjectWorkService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List projects visible to your account' })
  list(@CurrentUser() user: User, @Query() query: ProjectQueryDto) {
    return this.projects.list(user, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'View a project, its team, and task and milestone progress' })
  detail(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.projects.detail(user, id);
  }

  @Patch(':id')
  @Audit(AuditAction.PROJECT_UPDATE, 'Project')
  @ApiOperation({ summary: 'Update project details or set its status to cancelled' })
  update(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProjectDto, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    req.auditMetadata = { status: dto.status };
    return this.projects.update(req.auditManager!, user, id, dto);
  }

  @Post(':id/members')
  @Audit(AuditAction.PROJECT_MEMBER_ADD, 'Project')
  @ApiOperation({ summary: 'Add an active workspace user to the team' })
  @ApiConflictResponse({ type: ErrorResponseDto })
  addMember(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AddMemberDto, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    req.auditMetadata = { userId: dto.userId, role: dto.role };
    return this.projects.addMember(req.auditManager!, user, id, dto);
  }

  @Patch(':id/members/:userId')
  @Audit(AuditAction.PROJECT_MEMBER_UPDATE, 'Project')
  @ApiOperation({ summary: 'Change a team member role' })
  @ApiConflictResponse({ type: ErrorResponseDto })
  updateMember(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: MemberRoleDto, @Req() req: AuthRequest,
  ) {
    req.auditEntityId = id;
    req.auditMetadata = { userId, role: dto.role };
    return this.projects.updateMember(req.auditManager!, user, id, userId, dto);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  @Audit(AuditAction.PROJECT_MEMBER_REMOVE, 'Project')
  @ApiOperation({ summary: 'Remove a team member and unassign their tasks' })
  @ApiConflictResponse({ type: ErrorResponseDto })
  removeMember(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Param('userId', ParseUUIDPipe) userId: string,
    @Req() req: AuthRequest,
  ) {
    req.auditEntityId = id;
    req.auditMetadata = { userId };
    return this.projects.removeMember(req.auditManager!, user, id, userId);
  }

  @Get(':id/funding-summary')
  @ApiOperation({ summary: 'Summarize granted, spent, and remaining amounts by currency' })
  fundingSummary(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.funding.summary(user, id);
  }

  @Get(':id/grants')
  @ApiOperation({ summary: 'List project grants with their current spending totals' })
  grants(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Query() query: PaginationDto) {
    return this.funding.grants(user, id, query);
  }

  @Post(':id/grants')
  @Audit(AuditAction.GRANT_CREATE, 'Grant')
  @ApiOperation({ summary: 'Record a grant for a project' })
  async addGrant(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateGrantDto, @Req() req: AuthRequest) {
    const grant = await this.funding.addGrant(req.auditManager!, user, id, dto);
    req.auditEntityId = grant.id;
    req.auditMetadata = { projectId: id };
    return grant;
  }

  @Get(':id/expenses')
  @ApiOperation({ summary: 'List project expenses across all grants' })
  expenses(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Query() query: PaginationDto) {
    return this.funding.expenses(user, id, query);
  }

  @Post(':id/grants/:grantId/expenses')
  @Audit(AuditAction.EXPENSE_CREATE, 'Expense')
  @ApiOperation({ summary: 'Record an expense within the grant budget' })
  @ApiConflictResponse({ type: ErrorResponseDto })
  async addExpense(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Param('grantId', ParseUUIDPipe) grantId: string,
    @Body() dto: CreateExpenseDto, @Req() req: AuthRequest,
  ) {
    const expense = await this.funding.addExpense(req.auditManager!, user, id, grantId, dto);
    req.auditEntityId = expense.id;
    req.auditMetadata = { projectId: id, grantId };
    return expense;
  }

  @Get(':id/milestones')
  @ApiOperation({ summary: 'List project milestones with task progress' })
  milestones(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Query() query: PaginationDto) {
    return this.work.milestones(user, id, query);
  }

  @Post(':id/milestones')
  @Audit(AuditAction.MILESTONE_CREATE, 'Milestone')
  @ApiOperation({ summary: 'Create a milestone' })
  async addMilestone(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateMilestoneDto, @Req() req: AuthRequest,
  ) {
    const milestone = await this.work.addMilestone(req.auditManager!, user, id, dto);
    req.auditEntityId = milestone.id;
    req.auditMetadata = { projectId: id };
    return milestone;
  }

  @Patch(':id/milestones/:milestoneId')
  @Audit(AuditAction.MILESTONE_UPDATE, 'Milestone')
  @ApiOperation({ summary: 'Update a milestone' })
  updateMilestone(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Param('milestoneId', ParseUUIDPipe) milestoneId: string,
    @Body() dto: UpdateMilestoneDto, @Req() req: AuthRequest,
  ) {
    req.auditEntityId = milestoneId;
    req.auditMetadata = { projectId: id, status: dto.status };
    return this.work.updateMilestone(req.auditManager!, user, id, milestoneId, dto);
  }

  @Delete(':id/milestones/:milestoneId')
  @HttpCode(204)
  @Audit(AuditAction.MILESTONE_DELETE, 'Milestone')
  @ApiOperation({ summary: 'Delete a milestone while preserving its tasks' })
  removeMilestone(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Param('milestoneId', ParseUUIDPipe) milestoneId: string,
    @Req() req: AuthRequest,
  ) {
    req.auditEntityId = milestoneId;
    req.auditMetadata = { projectId: id };
    return this.work.removeMilestone(req.auditManager!, user, id, milestoneId);
  }

  @Get(':id/tasks')
  @ApiOperation({ summary: 'List tasks with status, assignee, priority, and overdue filters' })
  tasks(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Query() query: TaskQueryDto) {
    return this.work.tasks(user, id, query);
  }

  @Post(':id/tasks')
  @Audit(AuditAction.TASK_CREATE, 'Task')
  @ApiOperation({ summary: 'Create a task on a project you can access' })
  async addTask(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateTaskDto, @Req() req: AuthRequest) {
    const task = await this.work.addTask(req.auditManager!, user, id, dto);
    req.auditEntityId = task.id;
    req.auditMetadata = { projectId: id, assigneeId: task.assigneeId };
    return task;
  }

  @Patch(':id/tasks/:taskId')
  @Audit(AuditAction.TASK_UPDATE, 'Task')
  @ApiOperation({ summary: 'Change task status or edit details as the lead or an administrator' })
  updateTask(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: UpdateTaskDto, @Req() req: AuthRequest,
  ) {
    req.auditEntityId = taskId;
    req.auditMetadata = { projectId: id, status: dto.status, assigneeId: dto.assigneeId };
    return this.work.updateTask(req.auditManager!, user, id, taskId, dto);
  }

  @Delete(':id/tasks/:taskId')
  @HttpCode(204)
  @Audit(AuditAction.TASK_DELETE, 'Task')
  @ApiOperation({ summary: 'Delete a task as the lead or an administrator' })
  removeTask(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Param('taskId', ParseUUIDPipe) taskId: string,
    @Req() req: AuthRequest,
  ) {
    req.auditEntityId = taskId;
    req.auditMetadata = { projectId: id };
    return this.work.removeTask(req.auditManager!, user, id, taskId);
  }
}
