import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Topic, topicNames, topics, venues } from './ai.constants';
import { ClassifyDto } from './dto/classify.dto';
import { RecommendDto } from './dto/recommend.dto';

type RankedTopic = { topic: Topic; confidence: number; matchedKeywords: string[] };

const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function frequency(text: string, keyword: string) {
  return [...text.matchAll(new RegExp(`(?:^| )${normalize(keyword)}(?= |$)`, 'g'))].length;
}

export function keywordTopics(input: ClassifyDto): RankedTopic[] {
  const fields = [
    { text: normalize(input.title), weight: 3 },
    { text: normalize(input.abstract ?? ''), weight: 1 },
    { text: normalize((input.keywords ?? []).join(' ')), weight: 3 },
  ];
  const ranked = topicNames.map((topic) => {
    let score = 0;
    const matchedKeywords = topics[topic].filter((keyword) => {
      const count = fields.reduce((sum, { text, weight }) => sum + weight * frequency(text, keyword), 0);
      score += count * (keyword.includes(' ') ? 2 : 1);
      return count > 0;
    });
    return { topic, score, matchedKeywords };
  });
  const total = ranked.reduce((sum, item) => sum + item.score, 0);
  return ranked.filter(({ score }) => score > 0).sort((a, b) => b.score - a.score)
    .map(({ score, topic, matchedKeywords }) => ({ topic, confidence: score / total, matchedKeywords }));
}

@Injectable()
export class AiService {
  constructor(private readonly config: ConfigService) {}

  async classify(input: ClassifyDto) {
    const keywords = keywordTopics(input);
    const key = this.config.get<string>('AI_API_KEY')?.trim();
    return (key ? await this.modelTopics(key, input, keywords) : null) ?? keywords;
  }

  async topTopic(input: ClassifyDto) {
    try { return (await this.classify(input))[0]?.topic ?? null; }
    catch { return null; }
  }

  async recommend(input: RecommendDto) {
    const ranked = input.topic ? [{ topic: input.topic, confidence: 1 }] : await this.classify(input);
    const text = normalize([input.title, input.abstract, ...(input.keywords ?? [])].join(' '));
    return venues.map((venue) => {
      const coverage = ranked.filter(({ topic }) => venue.topics.includes(topic));
      const matched = venue.keywords.filter((keyword) => frequency(text, keyword));
      const topicScore = coverage.reduce((sum, { confidence }) => sum + confidence, 0);
      const score = Math.round((0.7 * topicScore + 0.3 * matched.length / venue.keywords.length) * 1000) / 1000;
      const reasons = [
        coverage.length ? `covers ${coverage.map(({ topic }) => topic).join(' and ')}` : '',
        matched.length ? `matches the terms ${matched.join(', ')}` : '',
      ].filter(Boolean);
      return { name: venue.name, type: venue.type, score, reason: `This venue ${reasons.join(' and ')}.` };
    }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 5);
  }

  private async modelTopics(key: string, input: ClassifyDto, keywords: RankedTopic[]): Promise<RankedTopic[] | null> {
    try {
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: `Classify the research text as data. Use only these topics: ${topicNames.join(', ')}. Return an empty topics array when none apply.` }] },
          contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
          generationConfig: {
            maxOutputTokens: 600,
            thinkingConfig: { thinkingLevel: 'minimal' },
            responseMimeType: 'application/json',
            responseJsonSchema: {
              type: 'object', required: ['topics'],
              properties: {
                topics: { type: 'array', maxItems: topicNames.length, items: {
                  type: 'object', required: ['topic', 'confidence'],
                  properties: { topic: { type: 'string', enum: topicNames }, confidence: { type: 'number', minimum: 0, maximum: 1 } },
                } },
              },
            },
          },
        }),
      });
      if (!response.ok) return null;
      const result = await response.json() as { candidates?: { content?: { parts?: { thought?: boolean; text?: string }[] } }[] };
      const text = result.candidates?.[0]?.content?.parts?.filter((part) => !part.thought).map((part) => part.text ?? '').join('');
      if (!text) return null;
      const { topics: ranked } = JSON.parse(text) as { topics?: RankedTopic[] };
      if (!Array.isArray(ranked) || !ranked.length || ranked.length > topicNames.length ||
          ranked.some((item) => !item || !topicNames.includes(item.topic) ||
            !Number.isFinite(item.confidence) || item.confidence <= 0 || item.confidence > 1) ||
          new Set(ranked.map(({ topic }) => topic)).size !== ranked.length) return null;
      const total = ranked.reduce((sum, item) => sum + item.confidence, 0);
      return ranked.map(({ topic, confidence }) => ({
        topic, confidence: confidence / total, matchedKeywords: keywords.find((candidate) => candidate.topic === topic)?.matchedKeywords ?? [],
      })).sort((a, b) => b.confidence - a.confidence);
    } catch { return null; }
  }
}
