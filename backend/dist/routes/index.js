"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_routes_1 = __importDefault(require("./auth.routes"));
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
router.use('/scan', scan_routes_1.default);
router.use('/scans', scan_routes_1.default);
router.use('/squads', squad_routes_1.default);
exports.default = router;
