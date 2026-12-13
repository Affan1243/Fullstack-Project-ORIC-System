import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SupervisionModule } from '../supervision/supervision.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

@Module({ imports: [AuditModule, NotificationsModule, SupervisionModule], controllers: [AnalyticsController], providers: [AnalyticsService] })
export class AnalyticsModule {}
