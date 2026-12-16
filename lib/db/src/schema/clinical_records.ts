import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const clinicalRecordsTable = pgTable("clinical_records", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull(),
  appointmentId: integer("appointment_id"),
  sessionDate: date("session_date", { mode: "date" }).notNull(),
  content: text("content").notNull(),
  recordType: text("record_type").notNull().default("evolution"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertClinicalRecordSchema = createInsertSchema(clinicalRecordsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertClinicalRecord = z.infer<typeof insertClinicalRecordSchema>;
export type ClinicalRecord = typeof clinicalRecordsTable.$inferSelect;
