import { Router, type IRouter, type Request, type Response } from "express";

declare const __BUILD_MAJOR__: number;
declare const __BUILD_MINOR__: number;
declare const __BUILD_PATCH__: number;
declare const __BUILD_NUMBER__: number;
declare const __BUILD_DATE__: string;

const router: IRouter = Router();

router.get("/build-info", (_req: Request, res: Response) => {
  res.json({
    version: `${__BUILD_MAJOR__}.${__BUILD_MINOR__}.${__BUILD_PATCH__}`,
    build: __BUILD_NUMBER__,
    builtAt: __BUILD_DATE__,
    semver: `${__BUILD_MAJOR__}.${__BUILD_MINOR__}.${__BUILD_PATCH__}+${__BUILD_NUMBER__}`,
  });
});

export default router;
