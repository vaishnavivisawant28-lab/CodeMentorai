import { Router } from "express";
import { db } from "@workspace/db";
import { projectsTable } from "@workspace/db";
import { eq, desc, count, and, or } from "drizzle-orm";
import {
  ListProjectsQueryParams,
  CreateProjectBody,
  GetProjectParams,
  UpdateProjectBody,
  UpdateProjectParams,
  DeleteProjectParams,
} from "@workspace/api-zod";

const router = Router();

// GET /api/projects
router.get("/projects", async (req, res) => {
  try {
    const query = ListProjectsQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: "Invalid query params" });
      return;
    }
    const { limit, offset, mine } = query.data;
    const userId = req.user?.id;

    let whereClause;
    if (mine && userId) {
      whereClause = eq(projectsTable.userId, userId);
    } else if (userId) {
      whereClause = or(
        eq(projectsTable.isPublic, true),
        eq(projectsTable.userId, userId)
      );
    } else {
      whereClause = eq(projectsTable.isPublic, true);
    }

    const [projects, totalResult] = await Promise.all([
      db
        .select()
        .from(projectsTable)
        .where(whereClause)
        .orderBy(desc(projectsTable.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(projectsTable).where(whereClause),
    ]);

    res.json({ projects, total: totalResult[0]?.count ?? 0 });
  } catch (err) {
    req.log.error({ err }, "Failed to list projects");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/projects
router.post("/projects", async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const body = CreateProjectBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const [project] = await db
      .insert(projectsTable)
      .values({
        ...body.data,
        userId: req.user.id,
        isPublic: body.data.isPublic ?? false,
      })
      .returning();

    res.status(201).json(project);
  } catch (err) {
    req.log.error({ err }, "Failed to create project");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/projects/:id
router.get("/projects/:id", async (req, res) => {
  try {
    const params = GetProjectParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, params.data.id));

    if (!project) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    // Private projects only visible to owner
    if (!project.isPublic && project.userId !== req.user?.id) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(project);
  } catch (err) {
    req.log.error({ err }, "Failed to get project");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/projects/:id
router.patch("/projects/:id", async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const params = UpdateProjectParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const body = UpdateProjectBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const [existing] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, params.data.id));

    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    if (existing.userId !== req.user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const [updated] = await db
      .update(projectsTable)
      .set({ ...body.data, updatedAt: new Date() })
      .where(
        and(
          eq(projectsTable.id, params.data.id),
          eq(projectsTable.userId, req.user.id)
        )
      )
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update project");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/projects/:id
router.delete("/projects/:id", async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const params = DeleteProjectParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const [existing] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, params.data.id));

    if (!existing || existing.userId !== req.user.id) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    await db.delete(projectsTable).where(eq(projectsTable.id, params.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete project");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
