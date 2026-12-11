import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map } from 'rxjs';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(map((value) => {
      if (value === undefined || (value && typeof value === 'object' && 'data' in value && 'meta' in value)) {
        return value;
      }
      return { data: value };
    }));
  }
}
