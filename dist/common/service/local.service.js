"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.localService = exports.LocalService = void 0;
const node_path_1 = require("node:path");
const promises_1 = require("node:fs/promises");
const node_crypto_1 = require("node:crypto");
const node_path_2 = __importDefault(require("node:path"));
class LocalService {
    async uploadAsset({ file, folder = "public" }) {
        await (0, promises_1.mkdir)((0, node_path_1.resolve)(`./assets/${folder}`), { recursive: true });
        const filePath = `assets/${folder}/${(0, node_crypto_1.randomUUID)()}${node_path_2.default.extname(file.originalname)}`;
        await (0, promises_1.writeFile)((0, node_path_1.resolve)(`./${filePath}`), file.buffer);
        return filePath;
    }
    async uploadAssets({ files, folder = "public" }) {
        return Promise.all(files.map((file) => this.uploadAsset({ file, folder })));
    }
    async deleteAsset(filePath) {
        await (0, promises_1.unlink)((0, node_path_1.resolve)(`./${filePath}`)).catch(() => { });
    }
    async deleteAssets(filePaths = []) {
        if (!filePaths.length)
            return;
        await Promise.all(filePaths.map((filePath) => (0, promises_1.unlink)((0, node_path_1.resolve)(`./${filePath}`)).catch(() => { })));
    }
}
exports.LocalService = LocalService;
exports.localService = new LocalService();
