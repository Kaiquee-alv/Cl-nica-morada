import { Router, type IRouter } from "express";
import { eq, and, gte, lte, count, sql } from "drizzle-orm";
import { db, appointmentsTable, patientsTable, paymentsTable } from "@workspace/db";
import {
  GetUpcomingAppointmentsQueryParams,
  GetMonthlyRevenueQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const [
    [{ todayCount }],
    [{ totalPatients }],
    monthAppointments,
    [{ pendingPayments }],
    monthlyRevenue,
  ] = await Promise.all([
    db
      .select({ todayCount: count() })
      .from(appointmentsTable)
      .where(and(
        gte(appointmentsTable.scheduledAt, todayStart),
        lte(appointmentsTable.scheduledAt, todayEnd),
      )),
    db.select({ totalPatients: count() }).from(patientsTable),
    db
      .select({ patientId: appointmentsTable.patientId, status: appointmentsTable.status })
      .from(appointmentsTable)
      .where(and(
        gte(appointmentsTable.scheduledAt, monthStart),
        lte(appointmentsTable.scheduledAt, monthEnd),
      )),
    db
      .select({ pendingPayments: count() })
      .from(paymentsTable)
      .where(eq(paymentsTable.status, "pending")),
    db
      .select({ amount: paymentsTable.amount })
      .from(paymentsTable)
      .where(and(
        eq(paymentsTable.status, "paid"),
        gte(paymentsTable.dueDate, monthStart),
        lte(paymentsTable.dueDate, monthEnd),
      )),
  ]);

  const uniquePatients = new Set(monthAppointments.map(a => a.patientId)).size;
  const completedThisMonth = monthAppointments.filter(a => a.status === "completed").length;
  const cancelledThisMonth = monthAppointments.filter(a => a.status === "cancelled").length;
  const revenue = monthlyRevenue.reduce((sum, p) => sum + Number(p.amount), 0);

  res.json({
    todayAppointments: Number(todayCount),
    monthlyPatients: uniquePatients,
    monthlyRevenue: revenue,
    pendingPayments: Number(pendingPayments),
    totalPatients: Number(totalPatients),
    completedThisMonth,
    cancelledThisMonth,
  });
});

router.get("/dashboard/upcoming-appointments", async (req, res): Promise<void> => {
  const params = GetUpcomingAppointmentsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const limit = params.data.limit ?? 10;
  const now = new Date();

  const rows = await db
    .select({
      id: appointmentsTable.id,
      patientId: appointmentsTable.patientId,
      patientName: patientsTable.name,
      scheduledAt: appointmentsTable.scheduledAt,
      duration: appointmentsTable.duration,
      status: appointmentsTable.status,
      notes: appointmentsTable.notes,
      createdAt: appointmentsTable.createdAt,
      updatedAt: appointmentsTable.updatedAt,
    })
    .from(appointmentsTable)
    .innerJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .where(and(
      gte(appointmentsTable.scheduledAt, now),
      eq(appointmentsTable.status, "scheduled"),
    ))
    .orderBy(appointmentsTable.scheduledAt)
    .limit(limit);

  res.json(rows);
});

router.get("/dashboard/monthly-revenue", async (req, res): Promise<void> => {
  const params = GetMonthlyRevenueQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const year = params.data.year ?? new Date().getFullYear();

  const monthNames = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez",
  ];

  const results = await db.execute(sql`
    SELECT 
      EXTRACT(MONTH FROM due_date::date) as month,
      EXTRACT(YEAR FROM due_date::date) as year,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN amount::numeric ELSE 0 END), 0) as revenue,
      COUNT(*) as appointment_count
    FROM payments
    WHERE EXTRACT(YEAR FROM due_date::date) = ${year}
    GROUP BY month, year
    ORDER BY month
  `);

  const monthData = (results.rows as Array<{ month: string; year: string; revenue: string; appointment_count: string }>).map((row) => ({
    month: Number(row.month),
    year: Number(row.year),
    label: monthNames[Number(row.month) - 1],
    revenue: Number(row.revenue),
    appointmentCount: Number(row.appointment_count),
  }));

  res.json(monthData);
});

export default router;
