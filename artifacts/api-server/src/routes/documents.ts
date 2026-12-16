import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, documentsTable } from "@workspace/db";
import {
  ListDocumentsQueryParams,
  DeleteDocumentParams,
} from "@workspace/api-zod";
import multer from "multer";
import { randomUUID } from "node:crypto";

// Vercel functions have a limited request payload size; keep uploads below it.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });
const router: IRouter = Router();

router.post("/documents/upload", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "Nenhum arquivo foi enviado." });
    return;
  }

  const patientId = Number.parseInt(req.body.patientId, 10);
  const name = typeof req.body.name === "string" && req.body.name.trim()
    ? req.body.name.trim()
    : req.file.originalname;

  if (!Number.isSafeInteger(patientId) || patientId <= 0) {
    res.status(400).json({ error: "patientId inválido." });
    return;
  }

  const fileUrl = `/api/documents/file/${randomUUID()}`;
  const [doc] = await db.insert(documentsTable).values({
    patientId,
    name,
    fileUrl,
    fileType: req.file.mimetype,
    fileSize: req.file.size,
    fileData: req.file.buffer,
  }).returning({
    id: documentsTable.id,
    patientId: documentsTable.patientId,
    name: documentsTable.name,
    fileUrl: documentsTable.fileUrl,
    fileType: documentsTable.fileType,
    fileSize: documentsTable.fileSize,
    createdAt: documentsTable.createdAt,
  });

  res.status(201).json(doc);
});

router.get("/documents/file/:fileKey", async (req, res): Promise<void> => {
  const fileKey = req.params.fileKey;
  if (typeof fileKey !== "string" || !/^[0-9a-f-]{36}$/i.test(fileKey)) {
    res.status(400).json({ error: "Identificador de arquivo inválido." });
    return;
  }

  const [doc] = await db.select({
    name: documentsTable.name,
    fileType: documentsTable.fileType,
    fileData: documentsTable.fileData,
  }).from(documentsTable).where(eq(documentsTable.fileUrl, `/api/documents/file/${fileKey}`)).limit(1);

  if (!doc?.fileData) {
    res.status(404).json({ error: "Arquivo não encontrado." });
    return;
  }

  res.setHeader("Content-Type", doc.fileType || "application/octet-stream");
  res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(doc.name)}`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.send(doc.fileData);
});

router.get("/documents", async (req, res): Promise<void> => {
  const params = ListDocumentsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const docs = await db.select({
    id: documentsTable.id,
    patientId: documentsTable.patientId,
    name: documentsTable.name,
    fileUrl: documentsTable.fileUrl,
    fileType: documentsTable.fileType,
    fileSize: documentsTable.fileSize,
    createdAt: documentsTable.createdAt,
  }).from(documentsTable)
    .where(eq(documentsTable.patientId, params.data.patientId))
    .orderBy(desc(documentsTable.createdAt));

  res.json(docs);
});

router.delete("/documents/:id", async (req, res): Promise<void> => {
  const params = DeleteDocumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(documentsTable)
    .where(eq(documentsTable.id, params.data.id))
    .returning({ id: documentsTable.id });

  if (!deleted) {
    res.status(404).json({ error: "Documento não encontrado." });
    return;
  }

  res.sendStatus(204);
});

export default router;
