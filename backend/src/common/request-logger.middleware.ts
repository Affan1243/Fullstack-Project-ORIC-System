import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class RequestLogger implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction) {
    const start = performance.now();
    response.once('finish', () => {
      this.logger.log(`${request.method} ${request.originalUrl.split('?')[0]} ${response.statusCode} ${Math.round(performance.now() - start)}ms`);
    });
    next();
  }
}
