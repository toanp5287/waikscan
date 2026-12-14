"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const drive_controller_1 = require("../controllers/drive.controller");
const router = (0, express_1.Router)();
router.get('/image/:fileId', drive_controller_1.streamDriveImage);
exports.default = router;
