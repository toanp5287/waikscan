"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeTreadmillImage = analyzeTreadmillImage;
const genai_1 = require("@google/genai");
const zod_1 = require("zod");
const env_1 = require("../config/env");
const appError_1 = require("../utils/appError");
const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const geminiResponseSchema = zod_1.z.object({
    isTreadmillScreen: zod_1.z.boolean(),
    calories: zod_1.z.number().min(0).default(0),
    durationMinutes: zod_1.z.number().min(0).nullable().default(null),
    distanceKm: zod_1.z.number().min(0).nullable().default(null),
    confidence: zod_1.z.enum(['HIGH', 'MEDIUM', 'LOW']).default('LOW'),
});
const ai = new genai_1.GoogleGenAI({ apiKey: env_1.env.GEMINI_API_KEY });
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
function applyPhysicalSanityCheck(input) {
    let needsReview = input.confidence === 'LOW';
    let reviewWarning = input.confidence === 'LOW'
        ? 'Ảnh hơi mờ, vui lòng kiểm tra lại số liệu.'
        : null;
    if (input.distanceKm !== null &&
        input.distanceKm > 0 &&
        input.durationMinutes !== null &&
        input.durationMinutes > 0) {
        const minutesPerKm = input.durationMinutes / input.distanceKm;
        if ((input.distanceKm < 3 && input.durationMinutes > 60) ||
            minutesPerKm > 30 ||
            minutesPerKm < 2.5) {
            needsReview = true;
            reviewWarning = 'Ảnh hơi mờ, vui lòng kiểm tra lại thời gian.';
        }
    }
    if (!reviewWarning &&
        input.distanceKm !== null &&
        input.distanceKm >= 0.3 &&
        input.calories > 0) {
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
function extractStatusCode(error) {
    if (typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        typeof error.status === 'number') {
        return error.status;
    }
    return null;
}
function stripJsonCodeFence(raw) {
    return raw
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
}
async function callGeminiWithModel(model, buffer, mimeType) {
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
                type: genai_1.Type.OBJECT,
                properties: {
                    isTreadmillScreen: {
                        type: genai_1.Type.BOOLEAN,
                        description: 'Ảnh có phải là màn hình máy chạy bộ hay không',
                    },
                    calories: {
                        type: genai_1.Type.NUMBER,
                        description: 'Số calo tiêu thụ (kcal)',
                    },
                    durationMinutes: {
                        type: genai_1.Type.NUMBER,
                        nullable: true,
                        description: 'Thời gian tập tính bằng phút',
                    },
                    distanceKm: {
                        type: genai_1.Type.NUMBER,
                        nullable: true,
                        description: 'Quãng đường tính bằng km',
                    },
                    confidence: {
                        type: genai_1.Type.STRING,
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
async function analyzeTreadmillImage(buffer, mimeType) {
    console.time('ai-scan');
    try {
        let rawText;
        try {
            rawText = await callGeminiWithModel(env_1.env.GEMINI_MODEL, buffer, mimeType);
        }
        catch (primaryError) {
            const status = extractStatusCode(primaryError);
            if (status === 404 && env_1.env.GEMINI_MODEL !== FALLBACK_GEMINI_MODEL) {
                console.warn(`[Gemini Service] Model "${env_1.env.GEMINI_MODEL}" không khả dụng (404), tự động chuyển sang "${FALLBACK_GEMINI_MODEL}".`);
                rawText = await callGeminiWithModel(FALLBACK_GEMINI_MODEL, buffer, mimeType);
            }
            else {
                throw primaryError;
            }
        }
        const parsedJson = JSON.parse(stripJsonCodeFence(rawText));
        const validated = geminiResponseSchema.parse(parsedJson);
        return applyPhysicalSanityCheck({
            isTreadmillScreen: validated.isTreadmillScreen,
            calories: Math.round(validated.calories * 10) / 10,
            durationMinutes: validated.durationMinutes !== null
                ? Math.round(validated.durationMinutes * 10) / 10
                : null,
            distanceKm: validated.distanceKm !== null
                ? Math.round(validated.distanceKm * 100) / 100
                : null,
            confidence: validated.confidence,
        });
    }
    catch (error) {
        const status = extractStatusCode(error);
        console.error('[Gemini Service Error]', {
            status,
            message: error instanceof Error ? error.message : 'Unknown error',
        });
        if (status === 429) {
            throw new appError_1.AppError('Hệ thống AI đang quá tải hoặc hết hạn mức tạm thời. Vui lòng thử lại sau ít phút.', 429);
        }
        throw new appError_1.AppError('Không thể phân tích ảnh bằng AI lúc này. Vui lòng thử lại.', 502);
    }
    finally {
        console.timeEnd('ai-scan');
    }
}
