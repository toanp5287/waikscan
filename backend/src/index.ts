import compression from 'compression';
import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorMiddleware } from './middlewares/error.middleware';
import apiRoutes from './routes';

const app = express();

app.use((_req, res, next) => {
  const startNs = process.hrtime.bigint();
  const originalWriteHead = res.writeHead.bind(res);

  res.writeHead = ((
    statusCode: number,
    ...args: unknown[]
  ): express.Response => {
    if (!res.headersSent) {
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
      res.setHeader('X-Response-Time', `${elapsedMs.toFixed(2)}ms`);
    }
    return (originalWriteHead as (...params: unknown[]) => express.Response)(
      statusCode,
      ...args
    );
  }) as typeof res.writeHead;

  next();
});

const ALLOWED_ORIGINS = Array.from(
  new Set(
    [
      'https://waikscan.vercel.app',
      'http://localhost:5173',
      env.FRONTEND_URL.replace(/\/+$/, ''),
    ].filter(Boolean)
  )
);

app.use(compression());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.replace(/\/+$/, '');
      if (ALLOWED_ORIGINS.includes(normalized)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin không được phép bởi CORS: ${origin}`));
    },
    credentials: true,
    exposedHeaders: ['X-Response-Time'],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Không tìm thấy đường dẫn API yêu cầu.',
  });
});

app.use(errorMiddleware);

app.listen(env.PORT, () => {
  console.log(
    `[WalkScan Backend] Server đang chạy tại http://localhost:${env.PORT} (${env.NODE_ENV})`
  );
});

export default app;
