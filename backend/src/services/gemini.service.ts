import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/appError';

export type ScanConfidence = 'HIGH' | 'MEDIUM' | 'LOW';

export interface TreadmillAnalysisResult {
  isTreadmillScreen: boolean;
  calories: number;
  durationMinutes: number | null;
  distanceKm: number | null;
  confidence: ScanConfidence;
}

const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const geminiResponseSchema = z.object({
  isTreadmillScreen: z.boolean(),
  calories: z.number().min(0).default(0),
  durationMinutes: z.number().min(0).nullable().default(null),
  distanceKm: z.number().min(0).nullable().default(null),
  confidence: z.enum(['HIGH', 'MEDIUM', 'LOW']).default('LOW'),
});

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

const TREADMILL_PROMPT = `Bạn là hệ thống OCR chuyên đọc màn hình máy chạy bộ (treadmill console).
Hãy phân tích hình ảnh được cung cấp và trả về JSON theo đúng schema yêu cầu:
- isTreadmillScreen: true nếu ảnh chụp màn hình/bảng điều khiển máy chạy bộ hoặc thiết bị tập cardio hiển thị thông số tập luyện, ngược lại false.
- calories: số calo đã đốt (kcal). Nếu không phải màn hình máy chạy bộ hoặc không đọc được, trả về 0.
- durationMinutes: tổng thời gian tập tính bằng phút (ví dụ 30:30 -> 30.5). Nếu không có, trả về null.
- distanceKm: quãng đường tính bằng km (nếu hiển thị miles thì quy đổi sang km bằng cách nhân 1.60934, làm tròn 2 chữ số thập phân). Nếu không có, trả về null.
- confidence: mức độ tin cậy khi đọc số liệu ("HIGH", "MEDIUM", hoặc "LOW").`;

function extractStatusCode(error: unknown): number | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
  ) {
    return (error as { status: number }).status;
  }
  return null;
}

function stripJsonCodeFence(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

async function callGeminiWithModel(
  model: string,
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          { text: TREADMILL_PROMPT },
          {
            inlineData: {
              mimeType,
              data: buffer.toString('base64'),
            },
          },
        ],
      },
    ],
    config: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isTreadmillScreen: {
            type: Type.BOOLEAN,
            description: 'Ảnh có phải là màn hình máy chạy bộ hay không',
          },
          calories: {
            type: Type.NUMBER,
            description: 'Số calo tiêu thụ (kcal)',
          },
          durationMinutes: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Thời gian tập tính bằng phút',
          },
          distanceKm: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Quãng đường tính bằng km',
          },
          confidence: {
            type: Type.STRING,
            enum: ['HIGH', 'MEDIUM', 'LOW'],
            description: 'Độ tin cậy của kết quả trích xuất',
          },
        },
        required: [
          'isTreadmillScreen',
          'calories',
          'durationMinutes',
          'distanceKm',
          'confidence',
        ],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('Gemini trả về phản hồi rỗng.');
  }
  return rawText;
}

export async function analyzeTreadmillImage(
  buffer: Buffer,
  mimeType: string
): Promise<TreadmillAnalysisResult> {
  try {
    let rawText: string;
    try {
      rawText = await callGeminiWithModel(env.GEMINI_MODEL, buffer, mimeType);
    } catch (primaryError: unknown) {
      const status = extractStatusCode(primaryError);
      if (status === 404 && env.GEMINI_MODEL !== FALLBACK_GEMINI_MODEL) {
        console.warn(
          `[Gemini Service] Model "${env.GEMINI_MODEL}" không khả dụng (404), tự động chuyển sang "${FALLBACK_GEMINI_MODEL}".`
        );
        rawText = await callGeminiWithModel(
          FALLBACK_GEMINI_MODEL,
          buffer,
          mimeType
        );
      } else {
        throw primaryError;
      }
    }

    const parsedJson: unknown = JSON.parse(stripJsonCodeFence(rawText));
    const validated = geminiResponseSchema.parse(parsedJson);

    return {
      isTreadmillScreen: validated.isTreadmillScreen,
      calories: Math.round(validated.calories * 10) / 10,
      durationMinutes:
        validated.durationMinutes !== null
          ? Math.round(validated.durationMinutes * 10) / 10
          : null,
      distanceKm:
        validated.distanceKm !== null
          ? Math.round(validated.distanceKm * 100) / 100
          : null,
      confidence: validated.confidence,
    };
  } catch (error: unknown) {
    console.error('[Gemini Service Error]', error);
    const status = extractStatusCode(error);
    if (status === 429) {
      throw new AppError(
        'Hệ thống AI đang quá tải hoặc hết hạn mức tạm thời. Vui lòng thử lại sau ít phút.',
        429
      );
    }
    throw new AppError(
      'Không thể phân tích ảnh bằng AI lúc này. Vui lòng thử lại.',
      502
    );
  }
}
