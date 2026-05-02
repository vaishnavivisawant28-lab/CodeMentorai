import { Router } from "express";
import { ExecuteCodeBody } from "@workspace/api-zod";
import { spawn } from "child_process";
import { writeFileSync, unlinkSync, mkdtempSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

const router = Router();

const EXECUTION_TIMEOUT_MS = 10_000;
const MAX_OUTPUT_BYTES = 50_000;

const LANG_CONFIG: Record<string, { ext: string; cmd: string; args?: string[] }> = {
  JavaScript: { ext: "js", cmd: "node" },
  TypeScript: { ext: "ts", cmd: "npx", args: ["tsx"] },
  Python: { ext: "py", cmd: "python3" },
  Ruby: { ext: "rb", cmd: "ruby" },
  PHP: { ext: "php", cmd: "php" },
  Go: { ext: "go", cmd: "go", args: ["run"] },
};

// POST /api/execute
router.post("/execute", async (req, res) => {
  try {
    const body = ExecuteCodeBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { code, language } = body.data;
    const config = LANG_CONFIG[language];

    if (!config) {
      res.json({
        stdout: "",
        stderr: `Code execution is not supported for ${language} in this environment.\n\nTip: You can run ${language} code locally or in a dedicated environment.`,
        exitCode: 1,
        timedOut: false,
      });
      return;
    }

    const dir = mkdtempSync(join(tmpdir(), "codementor-"));
    const filePath = join(dir, `code.${config.ext}`);

    try {
      writeFileSync(filePath, code, "utf8");

      const args = config.args ? [...config.args, filePath] : [filePath];
      const child = spawn(config.cmd, args, {
        timeout: EXECUTION_TIMEOUT_MS,
        env: {
          PATH: process.env.PATH,
          HOME: process.env.HOME,
        },
        cwd: dir,
      });

      let stdout = "";
      let stderr = "";
      let timedOut = false;

      child.stdout.on("data", (data: Buffer) => {
        stdout += data.toString();
        if (stdout.length > MAX_OUTPUT_BYTES) {
          stdout = stdout.slice(0, MAX_OUTPUT_BYTES) + "\n[Output truncated]";
          child.kill("SIGKILL");
        }
      });

      child.stderr.on("data", (data: Buffer) => {
        stderr += data.toString();
        if (stderr.length > MAX_OUTPUT_BYTES) {
          stderr = stderr.slice(0, MAX_OUTPUT_BYTES) + "\n[Output truncated]";
        }
      });

      const exitCode = await new Promise<number>((resolve) => {
        child.on("close", (code, signal) => {
          if (signal === "SIGKILL") {
            timedOut = true;
            resolve(1);
          } else {
            resolve(code ?? 0);
          }
        });
        child.on("error", () => resolve(1));

        setTimeout(() => {
          timedOut = true;
          child.kill("SIGKILL");
        }, EXECUTION_TIMEOUT_MS);
      });

      res.json({ stdout, stderr, exitCode, timedOut });
    } finally {
      try { unlinkSync(filePath); } catch {}
      try { require("fs").rmdirSync(dir); } catch {}
    }
  } catch (err) {
    req.log.error({ err }, "Code execution failed");
    res.json({
      stdout: "",
      stderr: "Execution failed due to a server error.",
      exitCode: 1,
      timedOut: false,
    });
  }
});

export default router;
