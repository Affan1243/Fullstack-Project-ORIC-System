import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { AuthRequest } from '../auth/auth-request';

export const uploadDirectory = resolve(__dirname, '../../uploads');
export const maxFileSize = 10 * 1024 * 1024;

export type DiskUpload = { originalname: string; filename: string; path: string; size: number };
const formats = new Map([
  ['.pdf', 'application/pdf'], ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
  ['.txt', 'text/plain'], ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
]);
const office = new Map([['.docx', 'word/document.xml'], ['.xlsx', 'xl/workbook.xml'], ['.pptx', 'ppt/presentation.xml']]);
const utf8 = new TextDecoder('utf-8', { fatal: true });

const { diskStorage } = require('multer');

export function diskUpload(directory: string, fields: number, accepts: (extension: string, mimeType: string) => boolean, message: string) {
  return FileInterceptor('file', {
    limits: { fileSize: maxFileSize + 1, files: 1, fields, fieldSize: 8192 },
    fileFilter: (_request, file, next) => {
      if (accepts(extname(file.originalname).toLowerCase(), file.mimetype)) next(null, true);
      else next(new BadRequestException(message), false);
    },
    storage: diskStorage({
      destination(_req: AuthRequest, _file: DiskUpload, next: (err: Error | null, folder?: string) => void) {
        mkdir(directory, { recursive: true }).then(() => next(null, directory), next);
      },
      filename(req: AuthRequest, _file: DiskUpload, next: (err: Error | null, name: string) => void) {
        const name = randomUUID();
        req.onAuditRollback = () => unlink(join(directory, name));
        next(null, name);
      },
    }),
  });
}

export const documentUpload = diskUpload(uploadDirectory, 3, (extension) => formats.has(extension),
  'Choose a PDF, Office document, image, or text file');

// Inspect only package metadata. Never extract the archive onto disk.
function officeMatches(buffer: Buffer, part: string, contentType: string) {
  try {
    if (buffer.readUInt32LE(0) !== 0x04034b50) return false;
    const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (end < 0 || end + 22 > buffer.length || buffer.readUInt32LE(end + 4) !== 0 ||
        end + 22 + buffer.readUInt16LE(end + 20) !== buffer.length) return false;
    let cursor = buffer.readUInt32LE(end + 16);
    if (cursor + buffer.readUInt32LE(end + 12) !== end) return false;
    const entries = buffer.readUInt16LE(end + 10);
    let hasPart = false;
    let manifest = '';
    for (let index = 0; index < entries; index++) {
      if (cursor + 46 > end || buffer.readUInt32LE(cursor) !== 0x02014b50) return false;
      const nameLength = buffer.readUInt16LE(cursor + 28);
      const next = cursor + 46 + nameLength + buffer.readUInt16LE(cursor + 30) + buffer.readUInt16LE(cursor + 32);
      if (next > end || (buffer.readUInt16LE(cursor + 8) & 1)) return false;
      const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
      if (name === part) hasPart = true;
      if (name === '[Content_Types].xml') {
        const size = buffer.readUInt32LE(cursor + 20);
        const local = buffer.readUInt32LE(cursor + 42);
        const method = buffer.readUInt16LE(cursor + 10);
        if (size > 262144 || local + 30 > cursor || buffer.readUInt32LE(local) !== 0x04034b50) return false;
        const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
        if (start + size > cursor || (method !== 0 && method !== 8)) return false;
        const data = buffer.subarray(start, start + size);
        manifest = utf8.decode(method === 8 ? inflateRawSync(data, { maxOutputLength: 262144 }) : data);
      }
      cursor = next;
    }
    return cursor === end && hasPart && manifest.includes(`/${part}`) && manifest.includes(`${contentType}.main+xml`);
  } catch { return false; }
}

function validContent(buffer: Buffer, ext: string, mimeType: string) {
  const part = office.get(ext);
  if (part) return officeMatches(buffer, part, mimeType);
  if (ext === '.pdf') return /^%PDF-[12]\.\d/.test(buffer.toString('ascii', 0, 9));
  if (ext === '.png') {
    return buffer.length >= 24 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
      buffer.toString('ascii', 12, 16) === 'IHDR';
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255 &&
      buffer.lastIndexOf(Buffer.from([255, 217])) > 2;
  }
  try {
    const text = utf8.decode(buffer);
    return !!text.length && !/[\u0000-\u0008\u000b\u000e-\u001f]/.test(text);
  } catch { return false; }
}

export async function verifyUpload(file?: DiskUpload) {
  if (!file || !file.size) throw new BadRequestException('Choose a non-empty file');
  if (file.size > maxFileSize) throw new PayloadTooLargeException('Files must be 10 MB or smaller');
  const ext = extname(file.originalname).toLowerCase();
  const mimeType = formats.get(ext);
  if (!mimeType || !validContent(await readFile(file.path), ext, mimeType)) {
    throw new BadRequestException('The file contents do not match the file type');
  }
  let originalName = file.originalname;
  try { originalName = utf8.decode(Buffer.from(originalName, 'latin1')); } catch {}
  if (originalName.length > 255 || /[\p{Cc}]/u.test(originalName)) throw new BadRequestException('The filename is invalid');
  return { originalName, storedName: file.filename, fileSize: file.size, mimeType };
}
