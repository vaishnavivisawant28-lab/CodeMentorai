import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import analysesRouter from "./analyses";
import projectsRouter from "./projects";
import executeRouter from "./execute";
import openaiAnalysesRouter from "./openai/analyses";
import buildInfoRouter from "./build-info";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(buildInfoRouter);
router.use(analysesRouter);
router.use(projectsRouter);
router.use(executeRouter);
router.use(openaiAnalysesRouter);

export default router;
