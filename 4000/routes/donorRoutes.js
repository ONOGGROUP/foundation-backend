"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const donorController_1 = require("../controllers/donorController");
const router = express_1.default.Router();
// Get all donors
router.post("/donors", donorController_1.getAllDonors);
// Search donors (optional)
router.post("/search", donorController_1.getAllDonors);
exports.default = router;
//# sourceMappingURL=donorRoutes.js.map