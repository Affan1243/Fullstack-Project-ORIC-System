import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { ProjectsModule } from '../projects/projects.module';
import { PublicationsController } from './publications.controller';
import { PublicationsService } from './publications.service';

@Module({ imports: [ProjectsModule, AiModule], controllers: [PublicationsController], providers: [PublicationsService] })
export class PublicationsModule {}
