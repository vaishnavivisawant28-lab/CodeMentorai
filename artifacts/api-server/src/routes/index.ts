import { Router, type IRouter } from "express";
import healthRouter from "./health";
import analysesRouter from "./analyses";
import openaiAnalysesRouter from "./openai/analyses";

const router: IRouter = Router();

router.use(healthRouter);
router.use(analysesRouter);
router.use(openaiAnalysesRouter);

export default router;
