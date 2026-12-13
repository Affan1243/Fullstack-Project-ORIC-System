import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { AuthRequest } from '../auth/auth-request';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { AiService } from './ai.service';
import { ClassifyDto } from './dto/classify.dto';
import { RecommendDto } from './dto/recommend.dto';

@ApiTags('AI')
@ApiBearerAuth()
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('classify') @HttpCode(200)
  @Audit(AuditAction.AI_CLASSIFY, 'AI')
  @ApiOperation({ summary: 'Rank research topics and explain keyword matches' })
  async classify(@Body() input: ClassifyDto, @Req() req: AuthRequest) {
    const results = await this.ai.classify(input);
    req.auditMetadata = { matches: results.length };
    return results;
  }

  @Post('recommend-venues') @HttpCode(200)
  @Audit(AuditAction.AI_RECOMMEND_VENUES, 'AI')
  @ApiOperation({ summary: 'Rank research venues by topic and keyword fit' })
  async recommend(@Body() input: RecommendDto, @Req() req: AuthRequest) {
    const results = await this.ai.recommend(input);
    req.auditMetadata = { matches: results.length };
    return results;
  }
}
