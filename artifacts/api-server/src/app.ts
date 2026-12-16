import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { timingSafeEqual } from "node:crypto";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
const allowedOrigins = process.env.CORS_ORIGIN?.split(",").map((origin) => origin.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Patient/clinical data must never be exposed by an unauthenticated deployment.
app.use("/api", (req, res, next) => {
  const expectedPassword = process.env.CLINIC_ACCESS_PASSWORD;
  if (!expectedPassword) {
    res.status(503).json({ error: "API indisponível: configure CLINIC_ACCESS_PASSWORD." });
    return;
  }

  const authorization = req.get("authorization") ?? "";
  const match = /^Basic\s+([A-Za-z0-9+/=]+)$/i.exec(authorization);
  let providedPassword = "";
  if (match) {
    try {
      const decoded = Buffer.from(match[1], "base64").toString("utf8");
      const separator = decoded.indexOf(":");
      if (separator >= 0) providedPassword = decoded.slice(separator + 1);
    } catch {
      providedPassword = "";
    }
  }

  const expected = Buffer.from(expectedPassword);
  const provided = Buffer.from(providedPassword);
  const authenticated = Boolean(match) && expected.length === provided.length && timingSafeEqual(expected, provided);
  if (!authenticated) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Clinic Manager", charset="UTF-8"');
    res.status(401).json({ error: "Autenticação necessária." });
    return;
  }
  next();
});

app.use("/api", router);

app.use((error: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = typeof error === "object" && error !== null && "code" in error && error.code === "LIMIT_FILE_SIZE"
    ? 413
    : 500;
  logger.error({ err: error, path: req.path }, "API request failed");
  res.status(status).json({ error: status === 413 ? "O arquivo excede o limite de 4 MB." : "Erro interno do servidor." });
});

export default app;
