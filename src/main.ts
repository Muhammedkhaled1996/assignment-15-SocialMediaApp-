import dns from "node:dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);
import express from "express";
import { authenticationController, postsController, usersController } from "./modules";
import { globalErrorHandling } from "./middleware";
import { ORIGINS, PORT } from "./config";
import { bootstrapDB } from "./DB/connections";
import cors from "cors";
import { rateLimiterService } from "./common/utils";
import helmet from "helmet";
import morgan from "morgan";
import { commentsController } from "./modules/comment";
import { cloudService } from "./common/service";
import { promisify } from "node:util";
import { pipeline } from "node:stream";
const s3ResponsePipe = promisify(pipeline);

const app: express.Application = express();

// allow frontend to access apis
var corsOptions = {
  origin: function (origin: string, callback: Function) {
    if (!ORIGINS.includes(origin)) {
      callback(new Error("unauthorized origin", { cause: { status: 401 } }));
    } else {
      callback(null, ORIGINS);
    }
  },
};

bootstrapDB(app, PORT);

const limiter = rateLimiterService.generateLimiter({});

app.use(cors(), helmet(), morgan("dev"), limiter, express.json());
app.use("/assets", express.static("./assets"));

app.all("/", async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<void> => {
  res.status(200).json({ message: "Done" });
  return;
});

app.get("/uploads/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  try {
    const Key = (req.params.path as string[]).join("/");
    const { Body, ContentType } = await cloudService.getAsset({ Key });
    const { download = "false", filename = (req.params.path as string[]).pop() } = req.query as {
      download?: "true" | "false";
      filename: string;
    };
    if (ContentType) {
      res.setHeader("Content-Type", ContentType);
      res.set("Cross-Origin-Resource-Policy", "cross-origin");
    }
    if (download == "true") {
      res.setHeader("Content-Disposition", `attachment;filename="${filename}"`);
    }
    return await s3ResponsePipe(Body as NodeJS.ReadableStream, res);
  } catch (error) {
    console.log({ error });
  }
});

app.use("/auth", authenticationController);
app.use("/user", usersController);
app.use("/post", postsController);
app.use("/comment", commentsController);

app.use(globalErrorHandling);
