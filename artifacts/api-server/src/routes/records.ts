import { Router, type IRouter } from "express";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { db, clinicalRecordsTable, patientsTable } from "@workspace/db";
import {
  ListRecordsQueryParams,
  CreateRecordBody,
  GetRecordParams,
  UpdateRecordParams,
  UpdateRecordBody,
  DeleteRecordParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/records", async (req, res): Promise<void> => {
  const params = ListRecordsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { patientId, dateFrom, dateTo } = params.data;

  const conditions = [];
  if (patientId) conditions.push(eq(clinicalRecordsTable.patientId, patientId));
  if (dateFrom) conditions.push(gte(clinicalRecordsTable.sessionDate, dateFrom));
  if (dateTo) conditions.push(lte(clinicalRecordsTable.sessionDate, dateTo));

  const rows = await db
    .select({
      id: clinicalRecordsTable.id,
      patientId: clinicalRecordsTable.patientId,
      patientName: patientsTable.name,
      appointmentId: clinicalRecordsTable.appointmentId,
      sessionDate: clinicalRecordsTable.sessionDate,
      content: clinicalRecordsTable.content,
      recordType: clinicalRecordsTable.recordType,
      createdAt: clinicalRecordsTable.createdAt,
      updatedAt: clinicalRecordsTable.updatedAt,
    })
    .from(clinicalRecordsTable)
    .innerJoin(patientsTable, eq(clinicalRecordsTable.patientId, patientsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(clinicalRecordsTable.sessionDate));

  res.json(rows);
});

router.post("/records", async (req, res): Promise<void> => {
  const parsed = CreateRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [patient] = await db
    .select({ name: patientsTable.name })
    .from(patientsTable)
    .where(eq(patientsTable.id, parsed.data.patientId));

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  const [record] = await db.insert(clinicalRecordsTable).values({
    ...parsed.data,
    recordType: parsed.data.recordType ?? "evolution",
  }).returning();

  res.status(201).json({ ...record, patientName: patient.name });
});

router.get("/records/:id", async (req, res): Promise<void> => {
  const params = GetRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      id: clinicalRecordsTable.id,
      patientId: clinicalRecordsTable.patientId,
      patientName: patientsTable.name,
      appointmentId: clinicalRecordsTable.appointmentId,
      sessionDate: clinicalRecordsTable.sessionDate,
      content: clinicalRecordsTable.content,
      recordType: clinicalRecordsTable.recordType,
      createdAt: clinicalRecordsTable.createdAt,
      updatedAt: clinicalRecordsTable.updatedAt,
    })
    .from(clinicalRecordsTable)
    .innerJoin(patientsTable, eq(clinicalRecordsTable.patientId, patientsTable.id))
    .where(eq(clinicalRecordsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  res.json(row);
});

router.put("/records/:id", async (req, res): Promise<void> => {
  const params = UpdateRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateRecordBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [updated] = await db
    .update(clinicalRecordsTable)
    .set(body.data)
    .where(eq(clinicalRecordsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  const [patient] = await db
    .select({ name: patientsTable.name })
    .from(patientsTable)
    .where(eq(patientsTable.id, updated.patientId));

  res.json({ ...updated, patientName: patient?.name ?? "" });
});

router.delete("/records/:id", async (req, res): Promise<void> => {
  const params = DeleteRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(clinicalRecordsTable)
    .where(eq(clinicalRecordsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
