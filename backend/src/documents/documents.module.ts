import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';

@Module({ imports: [ProjectsModule], controllers: [DocumentsController], providers: [DocumentsService] })
export class DocumentsModule {}
