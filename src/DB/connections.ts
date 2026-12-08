import mongoose from "mongoose";
import { DB_URI } from "../config.js";
import type { Application } from "express";
import { cacheService } from "../common/service/cache.service.js";
import { realtimeGateway } from "../modules/index.js";

export const bootstrapDB = async (app: Application, port: number) => {
  try {
    await mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 30000 });
    console.log(`DB Connected Successfully ❤️`);
    await cacheService.connect();
    const httpServer = app.listen(port, () => { console.log(`server starting in port ${port} 👌`) });
    realtimeGateway.initializeTo(httpServer)
  } catch (error) {
    console.log(error, "Error from mongo db connection");
    console.log(`Fail To Connect in DB 😢`);
  }
};
