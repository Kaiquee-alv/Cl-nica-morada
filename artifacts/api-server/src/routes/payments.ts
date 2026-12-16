import { Router, type IRouter } from "express";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { db, paymentsTable, patientsTable } from "@workspace/db";
import {
  ListPaymentsQueryParams,
  CreatePaymentBody,
  UpdatePaymentParams,
  UpdatePaymentBody,
  DeletePaymentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/payments", async (req, res): Promise<void> => {
  const params = ListPaymentsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { patientId, status, dateFrom, dateTo } = params.data;

  const conditions = [];
  if (patientId) conditions.push(eq(paymentsTable.patientId, patientId));
  if (status) conditions.push(eq(paymentsTable.status, status));
  if (dateFrom) conditions.push(gte(paymentsTable.dueDate, dateFrom));
  if (dateTo) conditions.push(lte(paymentsTable.dueDate, dateTo));

  const rows = await db
    .select({
      id: paymentsTable.id,
      patientId: paymentsTable.patientId,
      patientName: patientsTable.name,
      appointmentId: paymentsTable.appointmentId,
      amount: paymentsTable.amount,
      status: paymentsTable.status,
      paymentDate: paymentsTable.paymentDate,
      dueDate: paymentsTable.dueDate,
      notes: paymentsTable.notes,
      createdAt: paymentsTable.createdAt,
      updatedAt: paymentsTable.updatedAt,
    })
    .from(paymentsTable)
    .innerJoin(patientsTable, eq(paymentsTable.patientId, patientsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(paymentsTable.createdAt));

  res.json(rows);
});

router.get("/payments/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [row] = await db
    .select({
      id: paymentsTable.id,
      patientId: paymentsTable.patientId,
      patientName: patientsTable.name,
      appointmentId: paymentsTable.appointmentId,
      amount: paymentsTable.amount,
      status: paymentsTable.status,
      paymentDate: paymentsTable.paymentDate,
      dueDate: paymentsTable.dueDate,
      notes: paymentsTable.notes,
      createdAt: paymentsTable.createdAt,
      updatedAt: paymentsTable.updatedAt,
    })
    .from(paymentsTable)
    .innerJoin(patientsTable, eq(paymentsTable.patientId, patientsTable.id))
    .where(eq(paymentsTable.id, id));

  if (!row) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  res.json({ ...row, amount: Number(row.amount) });
});

router.post("/payments", async (req, res): Promise<void> => {
  const parsed = CreatePaymentBody.safeParse(req.body);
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

  const [payment] = await db.insert(paymentsTable).values({
    patientId: parsed.data.patientId,
    appointmentId: parsed.data.appointmentId ?? null,
    amount: String(parsed.data.amount),
    status: parsed.data.status ?? "pending",
    paymentDate: parsed.data.paymentDate ?? null,
    dueDate: parsed.data.dueDate,
    notes: parsed.data.notes ?? null,
  }).returning();

  res.status(201).json({ ...payment, patientName: patient.name, amount: Number(payment.amount) });
});

router.put("/payments/:id", async (req, res): Promise<void> => {
  const params = UpdatePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdatePaymentBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (body.data.amount !== undefined) updateData.amount = String(body.data.amount);
  if (body.data.status !== undefined) updateData.status = body.data.status;
  if (body.data.paymentDate !== undefined) updateData.paymentDate = body.data.paymentDate;
  if (body.data.dueDate !== undefined) updateData.dueDate = body.data.dueDate;
  if (body.data.notes !== undefined) updateData.notes = body.data.notes;

  const [updated] = await db
    .update(paymentsTable)
    .set(updateData)
    .where(eq(paymentsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  const [patient] = await db
    .select({ name: patientsTable.name })
    .from(patientsTable)
    .where(eq(patientsTable.id, updated.patientId));

  res.json({ ...updated, patientName: patient?.name ?? "", amount: Number(updated.amount) });
});

router.delete("/payments/:id", async (req, res): Promise<void> => {
  const params = DeletePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(paymentsTable)
    .where(eq(paymentsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
