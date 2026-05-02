import { Router } from "express";
import { db } from "@workspace/db";
import { analysesTable } from "@workspace/db";
import { eq, desc, count, sql } from "drizzle-orm";
import {
  ListAnalysesQueryParams,
  CreateAnalysisBody,
  GetAnalysisParams,
  DeleteAnalysisParams,
  GetRecentAnalysesQueryParams,
  UpdateAnalysisCodeBody,
  UpdateAnalysisCodeParams,
} from "@workspace/api-zod";

const router = Router();

// GET /api/analyses
router.get("/analyses", async (req, res) => {
  try {
    const query = ListAnalysesQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: "Invalid query params" });
      return;
    }
    const { limit, offset } = query.data;

    const [analyses, totalResult] = await Promise.all([
      db
        .select()
        .from(analysesTable)
        .orderBy(desc(analysesTable.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(analysesTable),
    ]);

    res.json({ analyses, total: totalResult[0]?.count ?? 0 });
  } catch (err) {
    req.log.error({ err }, "Failed to list analyses");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/analyses
router.post("/analyses", async (req, res) => {
  try {
    const body = CreateAnalysisBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    const { title, code, language } = body.data;

    const [analysis] = await db
      .insert(analysesTable)
      .values({ title, code, language, status: "pending" })
      .returning();

    res.status(201).json(analysis);
  } catch (err) {
    req.log.error({ err }, "Failed to create analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/analyses/stats/summary
router.get("/analyses/stats/summary", async (req, res) => {
  try {
    const [totalResult, completedResult, pendingResult, byLanguageResult, recentResult] =
      await Promise.all([
        db.select({ count: count() }).from(analysesTable),
        db
          .select({ count: count() })
          .from(analysesTable)
          .where(eq(analysesTable.status, "completed")),
        db
          .select({ count: count() })
          .from(analysesTable)
          .where(eq(analysesTable.status, "pending")),
        db
          .select({
            language: analysesTable.language,
            count: count(),
          })
          .from(analysesTable)
          .groupBy(analysesTable.language)
          .orderBy(desc(count())),
        db
          .select({ count: count() })
          .from(analysesTable)
          .where(
            sql`${analysesTable.createdAt} > now() - interval '7 days'`
          ),
      ]);

    res.json({
      total: totalResult[0]?.count ?? 0,
      completed: completedResult[0]?.count ?? 0,
      pending: pendingResult[0]?.count ?? 0,
      byLanguage: byLanguageResult,
      recentCount: recentResult[0]?.count ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get analysis stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/analyses/recent
router.get("/analyses/recent", async (req, res) => {
  try {
    const query = GetRecentAnalysesQueryParams.safeParse(req.query);
    const limit = query.success ? query.data.limit : 5;

    const analyses = await db
      .select()
      .from(analysesTable)
      .orderBy(desc(analysesTable.createdAt))
      .limit(limit);

    res.json({ analyses, total: analyses.length });
  } catch (err) {
    req.log.error({ err }, "Failed to get recent analyses");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/analyses/:id
router.get("/analyses/:id", async (req, res) => {
  try {
    const params = GetAnalysisParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const [analysis] = await db
      .select()
      .from(analysesTable)
      .where(eq(analysesTable.id, params.data.id));

    if (!analysis) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(analysis);
  } catch (err) {
    req.log.error({ err }, "Failed to get analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/analyses/:id (update code and reset status)
router.patch("/analyses/:id", async (req, res) => {
  try {
    const params = UpdateAnalysisCodeParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const body = UpdateAnalysisCodeBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const updates: Record<string, unknown> = {
      code: body.data.code,
      status: "pending",
      explanation: null,
      issues: null,
      optimizations: null,
      rootCause: null,
      fixes: null,
      suggestions: null,
      updatedAt: new Date(),
    };
    if (body.data.title) updates.title = body.data.title;

    const [analysis] = await db
      .update(analysesTable)
      .set(updates)
      .where(eq(analysesTable.id, params.data.id))
      .returning();

    if (!analysis) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(analysis);
  } catch (err) {
    req.log.error({ err }, "Failed to update analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/analyses/:id
router.delete("/analyses/:id", async (req, res) => {
  try {
    const params = DeleteAnalysisParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    await db.delete(analysesTable).where(eq(analysesTable.id, params.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
