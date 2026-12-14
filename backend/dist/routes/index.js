"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_routes_1 = __importDefault(require("./auth.routes"));
const cron_routes_1 = __importDefault(require("./cron.routes"));
const drive_routes_1 = __importDefault(require("./drive.routes"));
const notification_routes_1 = __importDefault(require("./notification.routes"));
const scan_routes_1 = __importDefault(require("./scan.routes"));
const squad_routes_1 = __importDefault(require("./squad.routes"));
const router = (0, express_1.Router)();
router.get('/health', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'WalkScan API đang hoạt động bình thường.',
        data: { status: 'ok' },
    });
});
router.use('/auth', auth_routes_1.default);
router.use('/drive', drive_routes_1.default);
router.use('/scan', scan_routes_1.default);
router.use('/scans', scan_routes_1.default);
router.use('/squads', squad_routes_1.default);
router.use('/teams', squad_routes_1.default);
router.use('/notifications', notification_routes_1.default);
router.use('/cron', cron_routes_1.default);
exports.default = router;
