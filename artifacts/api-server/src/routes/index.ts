import { Router, type IRouter } from "express";
import healthRouter from "./health";
import patientsRouter from "./patients";
import appointmentsRouter from "./appointments";
import recordsRouter from "./records";
import paymentsRouter from "./payments";
import dashboardRouter from "./dashboard";
import documentsRouter from "./documents";

const router: IRouter = Router();

router.use(healthRouter);
router.use(patientsRouter);
router.use(appointmentsRouter);
router.use(recordsRouter);
router.use(paymentsRouter);
router.use(dashboardRouter);
router.use(documentsRouter);

export default router;
