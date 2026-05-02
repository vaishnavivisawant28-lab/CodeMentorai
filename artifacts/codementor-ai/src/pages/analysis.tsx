import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetAnalysis,
  useUpdateAnalysisCode,
  getGetAnalysisQueryKey,
  getListAnalysesQueryKey,
  getGetAnalysisStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import MarkdownRenderer from "@/components/markdown-renderer";
import LanguageBadge from "@/components/language-badge";
import StatusBadge from "@/components/status-badge";
import CodeEditor from "@/components/code-editor";
import OutputPanel from "@/components/output-panel";
import { useStreamAnalysis } from "@/hooks/use-stream-analysis";
import {
  ArrowLeft, Sparkles, AlertTriangle, Zap, Copy, Check, RotateCcw,
  Bug, Wrench, Lightbulb, ShieldAlert, Play, Save, Edit3, X,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
}

const ANALYSIS_TABS = [
  { id: "explanation", label: "Explanation", icon: Sparkles, color: "text-primary border-primary" },
  { id: "issues", label: "Issues", icon: Bug, color: "text-orange-400 border-orange-400" },
  { id: "rootcause", label: "Root Cause", icon: AlertTriangle, color: "text-red-400 border-red-400" },
  { id: "fixes", label: "Fixes", icon: Wrench, color: "text-green-400 border-green-400" },
  { id: "optimizations", label: "Optimizations", icon: Zap, color: "text-yellow-400 border-yellow-400" },
  { id: "suggestions", label: "Ideas", icon: Lightbulb, color: "text-cyan-400 border-cyan-400" },
  { id: "security", label: "Security", icon: ShieldAlert, color: "text-destructive border-destructive" },
];

export default function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const analysisId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("explanation");
  const [autoStarted, setAutoStarted] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedCode, setEditedCode] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);
  const [showOutput, setShowOutput] = useState(false);

  const updateCode = useUpdateAnalysisCode();

  const { data: analysis, isLoading } = useGetAnalysis(analysisId, {
    query: {
      queryKey: getGetAnalysisQueryKey(analysisId),
      enabled: !!analysisId,
      refetchInterval: (data) => (data?.status === "analyzing" ? 2000 : false),
    },
  });

  const { content: streamContent, isStreaming, error: streamError, startStream, stopStream } = useStreamAnalysis(analysisId);

  useEffect(() => {
    if (!autoStarted && analysis?.status === "pending" && !isStreaming) {
      setAutoStarted(true);
      startStream();
    }
  }, [analysis?.status, autoStarted, isStreaming, startStream]);

  useEffect(() => {
    if (analysis?.code && !isEditing) {
      setEditedCode(analysis.code);
    }
  }, [analysis?.code, isEditing]);

  const handleCopyCode = async () => {
    const code = isEditing ? editedCode : analysis?.code;
    if (code) {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveCode = () => {
    if (!editedCode.trim()) return;
    updateCode.mutate(
      { id: analysisId, data: { code: editedCode } },
      {
        onSuccess: () => {
          setIsEditing(false);
          setAutoStarted(false);
          setExecResult(null);
          queryClient.invalidateQueries({ queryKey: getGetAnalysisQueryKey(analysisId) });
          queryClient.invalidateQueries({ queryKey: getListAnalysesQueryKey() });
          toast({ title: "Code saved", description: "Re-analyzing with updated code..." });
          setTimeout(() => startStream(), 500);
        },
        onError: () => toast({ variant: "destructive", title: "Failed to save code" }),
      }
    );
  };

  const handleRunCode = async () => {
    const code = isEditing ? editedCode : analysis?.code;
    if (!code || !analysis) return;

    setIsRunning(true);
    setShowOutput(true);
    setExecResult(null);

    try {
      const res = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language: analysis.language }),
      });
      const result = await res.json();
      setExecResult(result);
    } catch (e) {
      setExecResult({ stdout: "", stderr: "Failed to connect to execution service.", exitCode: 1, timedOut: false });
    } finally {
      setIsRunning(false);
    }
  };

  const handleReanalyze = () => {
    setAutoStarted(false);
    setExecResult(null);
    queryClient.invalidateQueries({ queryKey: getGetAnalysisQueryKey(analysisId) });
    startStream();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-shrink-0 h-14 border-b border-border flex items-center px-6 gap-3">
          <Skeleton className="h-4 w-4" /><Skeleton className="h-4 w-48" />
        </div>
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="h-48 w-full" /><Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="flex flex-col h-full items-center justify-center">
        <AlertTriangle className="h-8 w-8 text-destructive mb-3" />
        <p className="text-sm font-semibold text-foreground mb-1">Analysis not found</p>
        <p className="text-xs text-muted-foreground mb-4">This analysis may have been deleted.</p>
        <Button size="sm" onClick={() => setLocation("/")}>Go to workspace</Button>
      </div>
    );
  }

  const showStream = isStreaming && streamContent;
  const getTabContent = (tabId: string) => {
    switch (tabId) {
      case "explanation": return analysis.explanation;
      case "issues": return analysis.issues;
      case "rootcause": return analysis.rootCause;
      case "fixes": return analysis.fixes;
      case "optimizations": return analysis.optimizations;
      case "suggestions": return analysis.suggestions;
      case "security": return null;
      default: return null;
    }
  };

  const completedTabCount = ANALYSIS_TABS.filter(t => t.id !== "security" && getTabContent(t.id)).length;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 h-14 border-b border-border flex items-center px-4 gap-3">
        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => setLocation("/history")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <h1 className="text-sm font-semibold text-foreground truncate">{analysis.title}</h1>
          <LanguageBadge language={analysis.language} />
          <StatusBadge status={isStreaming ? "analyzing" : analysis.status} />
          {analysis.status === "completed" && (
            <Badge variant="outline" className="text-[10px] h-4 px-1.5 border-green-500/30 text-green-400">
              {completedTabCount} sections
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[11px] text-muted-foreground hidden md:block">
            {formatDistanceToNow(new Date(analysis.createdAt), { addSuffix: true })}
          </span>
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={handleRunCode} disabled={isRunning}>
            <Play className="h-3 w-3" />
            Run
          </Button>
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => { setIsEditing(false); setEditedCode(analysis.code); }}>
                <X className="h-3 w-3" />Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs gap-1.5" onClick={handleSaveCode} disabled={updateCode.isPending}>
                <Save className="h-3 w-3" />
                {updateCode.isPending ? "Saving..." : "Save & Re-analyze"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={() => setIsEditing(true)}>
                <Edit3 className="h-3 w-3" />Edit
              </Button>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={handleReanalyze} disabled={isStreaming}>
                <RotateCcw className="h-3 w-3" />Re-analyze
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Body: split view */}
      <div className="flex-1 overflow-hidden flex">
        {/* Left: Code + Output panel */}
        <div className="w-2/5 flex-shrink-0 border-r border-border flex flex-col overflow-hidden">
          {/* Code section */}
          <div className={cn("flex flex-col overflow-hidden", showOutput ? "flex-1" : "flex-1")}>
            <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/20 flex-shrink-0">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                {isEditing ? "✏️ Editing" : "Source Code"}
              </span>
              <div className="flex items-center gap-1">
                {isEditing && (
                  <span className="text-[10px] text-primary mr-2">Edit then save to re-analyze</span>
                )}
                <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-foreground" onClick={handleCopyCode}>
                  {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
            <div className={cn("overflow-hidden", showOutput ? "h-[55%]" : "flex-1")}>
              <CodeEditor
                value={isEditing ? editedCode : analysis.code}
                language={analysis.language}
                onChange={isEditing ? setEditedCode : undefined}
                readOnly={!isEditing}
                height="100%"
                minimap={false}
              />
            </div>
          </div>

          {/* Output section */}
          {showOutput && (
            <div className="h-[45%] border-t border-border flex flex-col overflow-hidden">
              <OutputPanel
                stdout={execResult?.stdout ?? ""}
                stderr={execResult?.stderr ?? ""}
                exitCode={execResult?.exitCode ?? 0}
                timedOut={execResult?.timedOut ?? false}
                isRunning={isRunning}
              />
            </div>
          )}
        </div>

        {/* Right: Analysis panel */}
        <div className="flex-1 overflow-hidden flex flex-col min-w-0">
          {showStream ? (
            <div className="flex-1 overflow-y-auto p-5">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-4 w-4 text-primary animate-pulse" />
                <span className="text-sm font-medium text-foreground">Analyzing your code...</span>
                <Button variant="ghost" size="sm" className="ml-auto h-6 text-xs text-muted-foreground" onClick={stopStream}>Stop</Button>
              </div>
              <MarkdownRenderer content={streamContent} isStreaming={isStreaming} />
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col">
              <div className="flex-shrink-0 border-b border-border px-2 overflow-x-auto">
                <TabsList className="h-10 bg-transparent rounded-none p-0 gap-0 flex-nowrap">
                  {ANALYSIS_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const content = tab.id !== "security" ? getTabContent(tab.id) : null;
                    const hasContent = !!content;
                    return (
                      <TabsTrigger
                        key={tab.id}
                        value={tab.id}
                        className={cn(
                          "text-[11px] h-10 rounded-none border-b-2 border-transparent px-3 gap-1.5 whitespace-nowrap font-medium",
                          `data-[state=active]:${tab.color} data-[state=active]:bg-transparent`,
                          "data-[state=active]:text-foreground",
                          activeTab === tab.id ? tab.color.replace("border-", "border-b-2 border-") : ""
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {tab.label}
                        {hasContent && (
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 ml-0.5" />
                        )}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>

              <div className="flex-1 overflow-y-auto">
                {ANALYSIS_TABS.map((tab) => {
                  const content = tab.id !== "security" ? getTabContent(tab.id) : null;
                  const Icon = tab.icon;
                  return (
                    <TabsContent key={tab.id} value={tab.id} className="m-0 p-5 min-h-full">
                      {content ? (
                        <MarkdownRenderer content={content} />
                      ) : (
                        <div className="flex flex-col items-center justify-center min-h-48 text-center">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3">
                            <Icon className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <p className="text-sm font-medium text-foreground mb-1">{tab.label} not yet analyzed</p>
                          <p className="text-xs text-muted-foreground mb-4">Run a focused analysis on just this section.</p>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1.5"
                            onClick={() => {
                              setAutoStarted(false);
                              startStream();
                            }}
                            disabled={isStreaming}
                          >
                            <Sparkles className="h-3 w-3" />
                            Analyze {tab.label}
                          </Button>
                        </div>
                      )}
                    </TabsContent>
                  );
                })}
              </div>
            </Tabs>
          )}

          {/* Error banner */}
          {streamError && (
            <div className="flex-shrink-0 border-t border-destructive/30 bg-destructive/10 px-5 py-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <p className="text-xs text-destructive">{streamError}</p>
              <Button variant="ghost" size="sm" className="ml-auto h-6 text-xs text-destructive" onClick={handleReanalyze}>Retry</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
