import { randomUUID } from 'node:crypto';
import { mkdir, open, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { DataSource, In } from 'typeorm';
import { Topic, venues } from '../ai/ai.constants';
import { Document } from '../documents/entities/document.entity';
import { DocumentVersion } from '../documents/entities/document-version.entity';
import { uploadDirectory } from '../documents/document-files';
import { Project } from '../projects/entities/project.entity';
import { Publication, PublicationStatus, PublicationType } from '../publications/entities/publication.entity';
import { User } from '../users/entities/user.entity';
import { demoProjectProposalIds } from './seed-projects';

const documentSamples = [
  { title: 'Oral history field guide', category: 'Research protocol', name: 'oral-history-guide', entries: [
    'Introduce the archive project, obtain written consent, and record the interview date and location.',
    'Add a separate consent choice for releasing audio. Record restrictions on public transcripts.',
    'Review the first transcript with the contributor before publishing it in the archive.',
  ] },
  { title: 'Stream sampling field notes', category: 'Field notes', name: 'stream-sampling', entries: [
    'Set upstream and downstream sampling points and note visible bank disturbance.',
    'Record daily rainfall and duplicate turbidity readings at each sampling point.',
  ] },
  { title: 'Clinic interview discussion guide', category: 'Research protocol', name: 'clinic-interview-guide', entries: [
    'Ask clinic coordinators to describe the screening referral and follow-up process.',
    'Ask how staff track referral outcomes and notify patients about follow-up appointments.',
  ] },
];

const papers: { title: string; abstract: string; topic: Topic; venue: number; year: number; cites: number; authors: string[]; project?: number; coAuthors?: string[] }[] = [
  { title: 'Coastal oral histories as evidence for community archives', abstract: 'This oral history study examines access decisions in community archives and describes how contributors review public transcripts.', topic: 'Social Sciences', venue: 19, year: 2024, cites: 28, authors: ['supervisor', 'researcher2'], project: 0 },
  { title: 'Measuring urban heat exposure along routes to school', abstract: 'Temperature observations reveal how shade and urban heat vary along walking routes and at roadside waiting points.', topic: 'Climate Science', venue: 11, year: 2025, cites: 16, authors: ['researcher', 'researcher2'], coAuthors: ['Dr. Imani Okafor'] },
  { title: 'Sediment response after urban stream restoration', abstract: 'A time series of turbidity and rainfall observations tracks sediment loads before and after restoration.', topic: 'Data Science', venue: 2, year: 2025, cites: 9, authors: ['researcher', 'researcher3'], project: 1 },
  { title: 'Follow-up pathways after community blood pressure screening', abstract: 'Staff interviews and records identify referral barriers after screening events in community primary care.', topic: 'Public Health', venue: 6, year: 2026, cites: 3, authors: ['supervisor2', 'researcher'], project: 2 },
  { title: 'Forecasting battery demand in university microgrids', abstract: 'Battery storage and solar power measurements inform a renewable energy forecasting model for campus microgrids.', topic: 'Renewable Energy', venue: 8, year: 2024, cites: 21, authors: ['supervisor2', 'researcher3'] },
  { title: 'Learning analytics for attendance interventions', abstract: 'This learning analytics study compares classroom engagement across courses using guided digital learning activities.', topic: 'Education Technology', venue: 15, year: 2025, cites: 12, authors: ['researcher2', 'reviewer'] },
  { title: 'Evaluating data privacy practices in university repositories', abstract: 'A comparison of authentication and access control requirements identifies tradeoffs for institutional data privacy.', topic: 'Cybersecurity', venue: 16, year: 2026, cites: 0, authors: ['reviewer2', 'supervisor'] },
  { title: 'Corrosion resistance in recycled polymer coatings', abstract: 'The study compares composite materials and polymer coating performance after controlled environmental exposure.', topic: 'Materials Science', venue: 13, year: 2024, cites: 19, authors: ['researcher3', 'supervisor2'] },
  { title: 'Interpretable machine learning for classifying wetland images', abstract: 'A computer vision comparison evaluates machine learning and classification performance under varying field lighting.', topic: 'Machine Learning and AI', venue: 0, year: 2026, cites: 0, authors: ['researcher', 'supervisor'], coAuthors: ['Dr. Ren Ito'] },
];

const sampleId = (kind: number, index: number) => `3b3c65cb-526e-4a5d-9cbf-623ae90100${kind}${index}`;

export async function seedResearchOutputs(db: DataSource) {
  const writtenFiles: string[] = [];
  try {
    return await db.transaction(async (manager) => {
      const projects = await manager.findBy(Project, { proposalId: In(demoProjectProposalIds) });
      const byProposal = new Map(projects.map((project) => [project.proposalId, project]));
      const projectAt = (index: number) => byProposal.get(demoProjectProposalIds[index]);
      const handles = [...new Set(papers.flatMap(({ authors }) => authors))];
      const users = await manager.findBy(User, { email: In(handles.map((handle) => `${handle}@researchhub.edu`)) });
      const byHandle = new Map(users.map((user) => [user.email.split('@')[0], user]));
      let documents = 0;
      let publications = 0;
      for (const [index, sample] of documentSamples.entries()) {
        const project = projectAt(index);
        if (!project) continue;
        const id = sampleId(1, index);
        const inserted = await manager.createQueryBuilder().insert().into(Document).values({
          id, projectId: project.id, title: sample.title, category: sample.category,
          currentVersion: sample.entries.length, createdById: project.leadId,
        }).orIgnore().returning('id').execute();
        if (!inserted.raw.length) continue;
        documents++;
        await mkdir(uploadDirectory, { recursive: true });
        for (const [version, note] of sample.entries.entries()) {
          const storedName = randomUUID();
          const path = join(uploadDirectory, storedName);
          const contents = Buffer.from(`${sample.title}\n\n${sample.entries.slice(0, version + 1).join('\n')}\n`);
          const handle = await open(path, 'wx');
          writtenFiles.push(path);
          try { await handle.writeFile(contents); } finally { await handle.close(); }
          await manager.insert(DocumentVersion, {
            documentId: id, versionNumber: version + 1, originalName: `${sample.name}.txt`, storedName,
            fileSize: contents.length, mimeType: 'text/plain', changeNote: version === 0 ? 'Initial version' : note,
            uploadedById: project.leadId,
          });
        }
      }
      for (const [index, paper] of papers.entries()) {
        const id = sampleId(2, index);
        const authors = paper.authors.map((handle) => byHandle.get(handle)!);
        const venue = venues[paper.venue];
        const status = index === 6 ? PublicationStatus.ACCEPTED : index === 8 ? PublicationStatus.SUBMITTED : PublicationStatus.PUBLISHED;
        const inserted = await manager.createQueryBuilder().insert().into(Publication).values({
          id, title: paper.title, abstract: paper.abstract, type: index === 8 ? PublicationType.PREPRINT : venue.type as PublicationType,
          venue: venue.name, year: paper.year, status, citationCount: paper.cites, topic: paper.topic,
          coAuthors: paper.coAuthors ?? [], createdById: authors[0].id,
          projectId: paper.project === undefined ? null : projectAt(paper.project)?.id ?? null,
        }).orIgnore().returning('id').execute();
        if (!inserted.raw.length) continue;
        publications++;
        await manager.createQueryBuilder().relation(Publication, 'authors').of(id).add(authors.map(({ id }) => id));
      }
      return { documents, publications };
    });
  } catch (error) {
    await Promise.allSettled(writtenFiles.map((path) => unlink(path)));
    throw error;
  }
}
