"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const compression_1 = __importDefault(require("compression"));
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const env_1 = require("./config/env");
const error_middleware_1 = require("./middlewares/error.middleware");
const routes_1 = __importDefault(require("./routes"));
const app = (0, express_1.default)();
app.use((_req, res, next) => {
    const startNs = process.hrtime.bigint();
    const originalWriteHead = res.writeHead.bind(res);
    res.writeHead = ((statusCode, ...args) => {
        if (!res.headersSent) {
            const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
            res.setHeader('X-Response-Time', `${elapsedMs.toFixed(2)}ms`);
        }
        return originalWriteHead(statusCode, ...args);
    });
    next();
});
const ALLOWED_ORIGINS = Array.from(new Set([
    'https://waikscan.vercel.app',
    'http://localhost:5173',
    env_1.env.FRONTEND_URL.replace(/\/+$/, ''),
].filter(Boolean)));
app.use((0, compression_1.default)());
app.use((0, cors_1.default)({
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
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use('/api', routes_1.default);
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: 'Không tìm thấy đường dẫn API yêu cầu.',
    });
});
app.use(error_middleware_1.errorMiddleware);
app.listen(env_1.env.PORT, () => {
    console.log(`[WalkScan Backend] Server đang chạy tại http://localhost:${env_1.env.PORT} (${env_1.env.NODE_ENV})`);
});
exports.default = app;
