import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const known = exception instanceof HttpException;
    const statusCode = known ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const detail = known ? exception.getResponse() : 'An unexpected error occurred';
    const body = typeof detail === 'string' ? { message: detail } : detail as {
      message?: string | string[];
      error?: string;
    };
    if (statusCode >= 500) this.logger.error(exception instanceof Error ? exception.stack : exception);
    response.status(statusCode).json({
      statusCode,
      message: body.message ?? 'Request failed',
      error: body.error ?? HttpStatus[statusCode],
      timestamp: new Date().toISOString(),
      path: request.originalUrl.split('?')[0],
    });
  }
}
