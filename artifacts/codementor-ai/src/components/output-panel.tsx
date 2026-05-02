import { Terminal, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface OutputPanelProps {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
  isRunning: boolean;
}

export default function OutputPanel({ stdout, stderr, exitCode, timedOut, isRunning }: OutputPanelProps) {
  const hasOutput = stdout || stderr;
  const isSuccess = exitCode === 0 && !timedOut;

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-muted/20">
        <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Output</span>
        {isRunning ? (
          <span className="ml-auto flex items-center gap-1.5 text-[11px] text-primary">
            <Clock className="h-3 w-3 animate-pulse" />
            Running...
          </span>
        ) : hasOutput ? (
          <span className={cn("ml-auto flex items-center gap-1.5 text-[11px]", isSuccess ? "text-green-400" : "text-destructive")}>
            {isSuccess ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
            {timedOut ? "Timed out" : `Exit ${exitCode}`}
          </span>
        ) : null}
      </div>
      <div className="flex-1 overflow-auto p-4">
        {isRunning ? (
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Executing code...
          </div>
        ) : !hasOutput ? (
          <p className="text-xs text-muted-foreground/60 italic">Run your code to see output here</p>
        ) : (
          <div className="space-y-3">
            {stdout && (
              <div>
                {stderr && <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-1">stdout</p>}
                <pre className="text-xs font-mono text-foreground whitespace-pre-wrap leading-relaxed">{stdout}</pre>
              </div>
            )}
            {stderr && (
              <div>
                {stdout && <p className="text-[10px] text-destructive uppercase tracking-wide mb-1">stderr</p>}
                <pre className={cn("text-xs font-mono whitespace-pre-wrap leading-relaxed", isSuccess ? "text-muted-foreground" : "text-destructive")}>{stderr}</pre>
              </div>
            )}
            {timedOut && (
              <p className="text-xs text-yellow-400 mt-2">⚠ Execution timed out after 10 seconds</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
