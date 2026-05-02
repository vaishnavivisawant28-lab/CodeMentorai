import { Router } from "express";
import { db } from "@workspace/db";
import { analysesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { StreamAnalysisParams, StreamAnalysisBody } from "@workspace/api-zod";

const router = Router();

// POST /api/openai/analyses/:id/analyze (SSE streaming)
router.post("/openai/analyses/:id/analyze", async (req, res) => {
  try {
    const params = StreamAnalysisParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const body = StreamAnalysisBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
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

    // Mark as analyzing
    await db
      .update(analysesTable)
      .set({ status: "analyzing", updatedAt: new Date() })
      .where(eq(analysesTable.id, params.data.id));

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const focusArea = body.data.focusArea;

    const systemPrompt = `You are CodeMentor AI, an expert software engineering assistant. You analyze code with precision and clarity. Always provide structured, actionable insights formatted in Markdown.`;

    let userPrompt = "";
    if (focusArea === "explanation" || focusArea === "all") {
      userPrompt += `## Code Explanation\nProvide a clear, thorough explanation of what this ${analysis.language} code does, its purpose, structure, and key concepts used.\n\n`;
    }
    if (focusArea === "issues" || focusArea === "all") {
      userPrompt += `## Potential Issues\nIdentify bugs, security vulnerabilities, edge cases, and problematic patterns. Be specific about line-level concerns where possible.\n\n`;
    }
    if (focusArea === "optimizations" || focusArea === "all") {
      userPrompt += `## Optimization Suggestions\nSuggest concrete improvements for performance, readability, maintainability, and best practices. Show improved code snippets where relevant.\n\n`;
    }

    userPrompt += `Here is the ${analysis.language} code to analyze:\n\n\`\`\`${analysis.language}\n${analysis.code}\n\`\`\``;

    let fullResponse = "";
    const stream = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    // Parse the response into sections and save to DB
    const explanationMatch = fullResponse.match(/## Code Explanation\s*([\s\S]*?)(?=## Potential Issues|## Optimization Suggestions|$)/);
    const issuesMatch = fullResponse.match(/## Potential Issues\s*([\s\S]*?)(?=## Optimization Suggestions|## Code Explanation|$)/);
    const optimizationsMatch = fullResponse.match(/## Optimization Suggestions\s*([\s\S]*?)(?=## Code Explanation|## Potential Issues|$)/);

    await db
      .update(analysesTable)
      .set({
        explanation: focusArea === "all" || focusArea === "explanation"
          ? (explanationMatch?.[1]?.trim() ?? fullResponse)
          : analysis.explanation,
        issues: focusArea === "all" || focusArea === "issues"
          ? (issuesMatch?.[1]?.trim() ?? null)
          : analysis.issues,
        optimizations: focusArea === "all" || focusArea === "optimizations"
          ? (optimizationsMatch?.[1]?.trim() ?? null)
          : analysis.optimizations,
        status: "completed",
        updatedAt: new Date(),
      })
      .where(eq(analysesTable.id, params.data.id));

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Failed to stream analysis");
    res.write(`data: ${JSON.stringify({ error: "Analysis failed" })}\n\n`);
    res.end();
  }
});

export default router;
