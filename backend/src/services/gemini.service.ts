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
  needsReview: boolean;
  reviewWarning: string | null;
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

const TREADMILL_PROMPT = `OCR màn hình LED 7 thanh máy chạy bộ (như Impulse, thường lóa đỏ/nhấp nháy PWM). Đọc kỹ từng chữ số theo đúng nhãn CALORIES, TIME, DISTANCE.
Quy tắc bắt buộc:
- TIME mặc định là MM:SS (Phút:Giây), VD 20:54 -> 20.9 phút, 30:12 -> 30.2 phút. Chỉ tính là giờ nếu có đủ 3 cụm HH:MM:SS hoặc rõ ràng > 60 phút.
- Đối chiếu chéo vật lý trước khi trả JSON: 1 km đi/chạy bộ tốn 3-25 phút và đốt 45-90 kcal.
Trả về JSON:
- isTreadmillScreen: true nếu là màn hình máy chạy bộ/cardio, ngược lại false.
- calories: kcal (>= 0, không rõ -> 0).
- durationMinutes: tổng phút (>= 0, không có -> null).
- distanceKm: km (miles * 1.60934, làm tròn 2 số thập phân, không có -> null).
- confidence: "HIGH" | "MEDIUM" | "LOW".`;

function applyPhysicalSanityCheck(input: {
  isTreadmillScreen: boolean;
  calories: number;
  durationMinutes: number | null;
  distanceKm: number | null;
  confidence: ScanConfidence;
}): TreadmillAnalysisResult {
  let needsReview = input.confidence === 'LOW';
  let reviewWarning: string | null =
    input.confidence === 'LOW'
      ? 'Ảnh hơi mờ, vui lòng kiểm tra lại số liệu.'
      : null;

  if (
    input.distanceKm !== null &&
    input.distanceKm > 0 &&
    input.durationMinutes !== null &&
    input.durationMinutes > 0
  ) {
    const minutesPerKm = input.durationMinutes / input.distanceKm;
    if (
      (input.distanceKm < 3 && input.durationMinutes > 60) ||
      minutesPerKm > 30 ||
      minutesPerKm < 2.5
    ) {
      needsReview = true;
      reviewWarning = 'Ảnh hơi mờ, vui lòng kiểm tra lại thời gian.';
    }
  }

  if (
    !reviewWarning &&
    input.distanceKm !== null &&
    input.distanceKm >= 0.3 &&
    input.calories > 0
  ) {
    const kcalPerKm = input.calories / input.distanceKm;
    if (kcalPerKm < 25 || kcalPerKm > 150) {
      needsReview = true;
      reviewWarning =
        'Số liệu calo và quãng đường có vẻ lệch nhau, vui lòng kiểm tra lại.';
    }
  }

  return {
    ...input,
    needsReview,
    reviewWarning,
  };
}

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
  const isGemini25 = model.includes('2.5');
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
      ...(isGemini25 ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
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
  console.time('ai-scan');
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

    return applyPhysicalSanityCheck({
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
    });
  } catch (error: unknown) {
    const status = extractStatusCode(error);
    console.error('[Gemini Service Error]', {
      status,
      message: error instanceof Error ? error.message : 'Unknown error',
    });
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
  } finally {
    console.timeEnd('ai-scan');
  }
}
