"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamDriveImage = streamDriveImage;
const zod_1 = require("zod");
const drive_service_1 = require("../services/drive.service");
const fileIdParamsSchema = zod_1.z.object({
    fileId: zod_1.z.string().trim().min(1, 'Thiếu mã ảnh Google Drive.'),
});
async function streamDriveImage(req, res, next) {
    try {
        const { fileId } = fileIdParamsSchema.parse(req.params);
        const { stream, contentType } = await (0, drive_service_1.getDriveImageStream)(fileId);
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        stream.on('error', (streamError) => {
            console.error('[Drive Image Stream Error]', streamError);
            if (!res.headersSent) {
                next(streamError);
            }
            else {
                res.end();
            }
        });
        stream.pipe(res);
    }
    catch (error) {
        next(error);
    }
}
