import express from "express";
import cors from "cors";

import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import monitorRoutes from "./routes/monitor.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";

const app = express();


app.use(
  cors({
    origin: env.clientUrl,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE"],
    optionsSuccessStatus: 204,
    maxAge: 86400,
  }),
);
app.use(express.json());

app.use("/health", healthRoutes);
app.use("/api/v1/monitors", monitorRoutes);

// app.get("/test-error", (_req, _res, next) => {
//   next(new Error("Test error"));
// });

// Error handler must be registered after routes.
app.use(errorHandler);


export default app;