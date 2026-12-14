"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const squad_controller_1 = require("../controllers/squad.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const teamChallenge_routes_1 = __importDefault(require("./teamChallenge.routes"));
const router = (0, express_1.Router)();
// Endpoint công khai cho màn hình lời mời trước khi đăng nhập
router.get('/invite-info/:inviteCode', squad_controller_1.getSquadInviteInfoHandler);
router.use('/:teamId/challenges', teamChallenge_routes_1.default);
router.use(auth_middleware_1.authMiddleware);
router.get('/', squad_controller_1.getSquadsHandler);
router.post('/', squad_controller_1.createSquadHandler);
router.post('/join', squad_controller_1.joinSquadHandler);
router.get('/:id/feed', squad_controller_1.getSquadFeedHandler);
router.delete('/:id/leave', squad_controller_1.leaveSquadHandler);
exports.default = router;
