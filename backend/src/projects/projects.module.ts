import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProjectFundingService } from './project-funding.service';
import { ProjectWorkService } from './project-work.service';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';

@Module({ imports: [NotificationsModule], controllers: [ProjectsController],
  providers: [ProjectsService, ProjectFundingService, ProjectWorkService], exports: [ProjectsService] })
export class ProjectsModule {}
