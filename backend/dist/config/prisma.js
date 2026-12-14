"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const pg_1 = require("pg");
const adapter_pg_1 = require("@prisma/adapter-pg");
const client_1 = require("@prisma/client");
const env_1 = require("./env");
const globalForPrisma = globalThis;
const pool = globalForPrisma.pgPool ??
    new pg_1.Pool({
        connectionString: env_1.env.DATABASE_URL,
        max: 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
    });
const adapter = new adapter_pg_1.PrismaPg(pool);
exports.prisma = globalForPrisma.prisma ?? new client_1.PrismaClient({ adapter });
if (env_1.env.NODE_ENV !== 'production') {
    globalForPrisma.pgPool = pool;
    globalForPrisma.prisma = exports.prisma;
}
