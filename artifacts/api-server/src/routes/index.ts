import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import profileRouter from "./profile";
import orgRouter from "./org";
import entriesRouter from "./entries";
import dashboardRouter from "./dashboard";
import scopeRouter from "./scope";
import adminRouter from "./admin";
import exportRouter from "./export";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(profileRouter);
router.use(orgRouter);
router.use(entriesRouter);
router.use(dashboardRouter);
router.use(scopeRouter);
router.use(adminRouter);
router.use(exportRouter);

export default router;
