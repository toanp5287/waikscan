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

app.use(compression());
app.use(
  cors({
    origin: env.FRONTEND_URL,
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
