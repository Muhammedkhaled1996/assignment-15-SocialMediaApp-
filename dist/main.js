"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_dns_1 = __importDefault(require("node:dns"));
node_dns_1.default.setServers(["8.8.8.8", "8.8.4.4"]);
const express_1 = __importDefault(require("express"));
const modules_1 = require("./modules");
const middleware_1 = require("./middleware");
const config_1 = require("./config");
const connections_1 = require("./DB/connections");
const cors_1 = __importDefault(require("cors"));
const utils_1 = require("./common/utils");
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const service_1 = require("./common/service");
const exception_1 = require("./common/exception");
const notification_1 = require("./modules/notification");
const node_util_1 = require("node:util");
const node_stream_1 = require("node:stream");
const express_2 = require("graphql-http/lib/use/express");
const schema_1 = require("./modules/graphql/schema");
const s3ResponsePipe = (0, node_util_1.promisify)(node_stream_1.pipeline);
const app = (0, express_1.default)();
var corsOptions = {
    origin: function (origin, callback) {
        if (!config_1.ORIGINS.includes(origin)) {
            callback(new Error("unauthorized origin", { cause: { status: 401 } }));
        }
        else {
            callback(null, config_1.ORIGINS);
        }
    },
};
(0, connections_1.bootstrapDB)(app, config_1.PORT);
const limiter = utils_1.rateLimiterService.generateLimiter({});
app.use((0, cors_1.default)(), (0, helmet_1.default)(), (0, morgan_1.default)("dev"), limiter, express_1.default.json());
app.use("/assets", express_1.default.static("./assets"));
app.all("/graphql", (0, express_2.createHandler)({ schema: schema_1.schema, context: (req) => ({ req }) }));
app.all("/", async (req, res, next) => {
    res.status(200).json({ message: "Done" });
    return;
});
app.get("/uploads/preSigned/*path", async (req, res, next) => {
    try {
        const pathSegments = Array.isArray(req.params.path) ? req.params.path : String(req.params.path).split("/");
        const Key = pathSegments.join("/");
        const { download = "false", filename = pathSegments.at(-1) || "file" } = req.query;
        const url = await service_1.cloudService.createPreSignedFetchAssetLink({
            Key,
            download,
            filename,
        });
        return res.status(200).json({ message: "Done", url });
    }
    catch (error) {
        console.error({ error });
        return next(new exception_1.ConflictException(error?.message || "Something went wrong"));
    }
});
app.get("/uploads/*path", async (req, res, next) => {
    try {
        const Key = req.params.path.join("/");
        const { Body, ContentType } = await service_1.cloudService.getAsset({ Key });
        const { download = "false", filename = req.params.path.pop() } = req.query;
        if (ContentType) {
            res.setHeader("Content-Type", ContentType);
            res.set("Cross-Origin-Resource-Policy", "cross-origin");
        }
        if (download == "true") {
            res.setHeader("Content-Disposition", `attachment;filename="${filename}"`);
        }
        return await s3ResponsePipe(Body, res);
    }
    catch (error) {
        console.log({ error });
    }
});
app.use("/auth", modules_1.authenticationController);
app.use("/user", modules_1.usersController);
app.use("/post", modules_1.postsController);
app.use("/comment", modules_1.commentController);
app.use("/notification", notification_1.notificationController);
app.use("/chat", modules_1.chatController);
app.use(middleware_1.globalErrorHandling);
