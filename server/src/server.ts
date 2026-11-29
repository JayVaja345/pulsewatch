// import app from "./app.js";
// import { env } from "./config/env.js";

// app.listen(env.port, () => {
//   console.log(
//     `PulseWatch API running on http://localhost:${env.port}`,
//   );
// });


import app from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";

const server = app.listen(env.port, () => {
  console.log(
    `PulseWatch API running on http://localhost:${env.port}`,
  );
});

let shutdownPromise: Promise<void> | null = null;

async function shutdown(signal: string) {
  if (shutdownPromise) return shutdownPromise;

  shutdownPromise = (async () => {
    console.log(`\n${signal} received. Shutting down API...`);

    try {
      // 1. Stop accepting new HTTP connections
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });

      // 2. Disconnect Prisma
      await prisma.$disconnect();

      console.log("PulseWatch API shut down successfully.");
    } catch (error) {
      console.error("Error during API shutdown:", error);
      process.exitCode = 1;
    }
  })();

  return shutdownPromise;
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
