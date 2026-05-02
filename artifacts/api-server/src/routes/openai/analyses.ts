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

    await db
      .update(analysesTable)
      .set({ status: "analyzing", updatedAt: new Date() })
      .where(eq(analysesTable.id, params.data.id));

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const focusArea = body.data.focusArea;

    const systemPrompt = `You are CodeMentor AI, a world-class software engineering assistant. You analyze code with surgical precision and write in clear, actionable Markdown.

When analyzing code, you:
1. Identify errors and trace them to their ROOT CAUSE — not just surface symptoms
2. Provide SPECIFIC FIXES with corrected code snippets, not vague advice
3. Give CONCRETE suggestions with examples
4. Rate severity of issues (🔴 Critical, 🟠 High, 🟡 Medium, 🟢 Low)
5. Always format improved code as proper Markdown code blocks with language identifiers`;

    let userPrompt = `Analyze this ${analysis.language} code:\n\n\`\`\`${analysis.language.toLowerCase()}\n${analysis.code}\n\`\`\`\n\n`;

    if (focusArea === "all") {
      userPrompt += `Provide a complete analysis with ALL of the following sections:

## 📖 Code Explanation
Explain what this code does, its purpose, architecture, and key patterns. Be thorough but concise.

## 🐛 Issues & Root Causes
For each issue found:
- **Issue**: What the problem is
- **Root Cause**: WHY this happens (the underlying cause, not just the symptom)
- **Severity**: Rate it 🔴🟠🟡🟢
- **Example trigger**: Show what input/condition causes the problem

## 🔧 Fixes
For each issue above, provide the exact corrected code with explanation of the fix.

## ⚡ Optimizations
Performance improvements, algorithmic complexity reductions, and efficiency wins. Show before/after code.

## 💡 Creative Suggestions
3-5 innovative ideas to extend or improve this code — new features, design patterns, or approaches the developer may not have considered.

## 🔒 Security Notes
Any security vulnerabilities, injection risks, or unsafe patterns with remediation.`;
    } else if (focusArea === "explanation") {
      userPrompt += `## 📖 Code Explanation\nExplain what this code does, its purpose, architecture, data flow, and key patterns used.`;
    } else if (focusArea === "issues") {
      userPrompt += `## 🐛 Issues & Root Causes\nFind all bugs, edge cases, and anti-patterns. For EACH issue:\n- **Issue**: The problem\n- **Root Cause**: The underlying WHY\n- **Severity**: 🔴🟠🟡🟢\n- **Trigger**: What causes it`;
    } else if (focusArea === "fixes") {
      userPrompt += `## 🔧 Fixes\nProvide complete, corrected code for every issue in this code. Show before/after for each fix with explanation.`;
    } else if (focusArea === "optimizations") {
      userPrompt += `## ⚡ Optimizations\nSuggest concrete improvements for performance, readability, and maintainability. Include rewritten code examples.`;
    } else if (focusArea === "rootcause") {
      userPrompt += `## 🔍 Root Cause Analysis\nDig deep into the fundamental problems in this code. For each issue, trace the error from symptom → root cause → fix. Explain WHY the problem exists, not just what it is.`;
    } else if (focusArea === "suggestions") {
      userPrompt += `## 💡 Creative Suggestions & Ideas\nProvide 5+ innovative suggestions for extending, improving, or reimagining this code. Include alternative approaches, design patterns, new features, and creative ideas the developer may not have considered.`;
    }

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

    // Parse sections from the full response
    const extract = (pattern: RegExp) => {
      const m = fullResponse.match(pattern);
      return m?.[1]?.trim() ?? null;
    };

    const explanationText = extract(/##\s*📖 Code Explanation\s*([\s\S]*?)(?=##\s*[🐛🔧⚡💡🔒]|$)/);
    const issuesText = extract(/##\s*🐛 Issues.*?\s*([\s\S]*?)(?=##\s*[📖🔧⚡💡🔒]|$)/);
    const fixesText = extract(/##\s*🔧 Fixes\s*([\s\S]*?)(?=##\s*[📖🐛⚡💡🔒]|$)/);
    const optimizationsText = extract(/##\s*⚡ Optimizations\s*([\s\S]*?)(?=##\s*[📖🐛🔧💡🔒]|$)/);
    const suggestionsText = extract(/##\s*💡 Creative Suggestions.*?\s*([\s\S]*?)(?=##\s*[📖🐛🔧⚡🔒]|$)/);
    const securityText = extract(/##\s*🔒 Security.*?\s*([\s\S]*?)(?=##\s*[📖🐛🔧⚡💡]|$)/);
    const rootCauseText = extract(/##\s*🔍 Root Cause.*?\s*([\s\S]*?)(?=##\s*[📖🐛🔧⚡💡🔒]|$)/);

    await db
      .update(analysesTable)
      .set({
        explanation: explanationText ?? (focusArea === "explanation" ? fullResponse : analysis.explanation),
        issues: issuesText ?? (focusArea === "issues" ? fullResponse : analysis.issues),
        optimizations: optimizationsText ?? (focusArea === "optimizations" ? fullResponse : analysis.optimizations),
        rootCause: rootCauseText ?? (securityText ? `## 🔒 Security Notes\n${securityText}` : null) ?? (focusArea === "rootcause" ? fullResponse : analysis.rootCause),
        fixes: fixesText ?? (focusArea === "fixes" ? fullResponse : analysis.fixes),
        suggestions: suggestionsText ?? (focusArea === "suggestions" ? fullResponse : analysis.suggestions),
        status: "completed",
        updatedAt: new Date(),
      })
      .where(eq(analysesTable.id, params.data.id));

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Failed to stream analysis");
    try {
      await db
        .update(analysesTable)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(analysesTable.id, Number(req.params.id)));
    } catch {}
    res.write(`data: ${JSON.stringify({ error: "Analysis failed" })}\n\n`);
    res.end();
  }
});

export default router;
