import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { AuthRequest } from '../auth-request';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);
