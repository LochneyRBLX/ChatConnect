import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { storage } from "./storage";
import { hashPassword } from "./auth";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

async function createTestUserIfNeeded() {
  try {
    console.log("Checking for test user...");
    const testUser = await storage.getUserByUsername("test");
    if (!testUser) {
      console.log("Creating test user...");
      const hashedPassword = await hashPassword("password");
      const user = await storage.createUser({
        username: "test",
        displayName: "Test User",
        password: hashedPassword,
      });
      console.log(`Test user created with ID: ${user.id}`);
      return user;
    } else {
      console.log(`Test user already exists with ID: ${testUser.id}`);
      return testUser;
    }
  } catch (error) {
    console.error("Error creating test user:", error);
    return null;
  }
}

(async () => {
  const server = await registerRoutes(app);

  // Create test user for development
  if (app.get("env") === "development") {
    const testUser = await createTestUserIfNeeded();
    if (testUser) {
      console.log(`Test user available. Username: test, Password: password, ID: ${testUser.id}`);
    }
  }

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();