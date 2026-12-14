import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getDriveImageStream } from '../services/drive.service';

const fileIdParamsSchema = z.object({
  fileId: z.string().trim().min(1, 'Thiếu mã ảnh Google Drive.'),
});

export async function streamDriveImage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { fileId } = fileIdParamsSchema.parse(req.params);
    const { stream, contentType } = await getDriveImageStream(fileId);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    stream.on('error', (streamError: unknown) => {
      console.error('[Drive Image Stream Error]', streamError);
      if (!res.headersSent) {
        next(streamError);
      } else {
        res.end();
      }
    });

    stream.pipe(res);
  } catch (error: unknown) {
    next(error);
  }
}
