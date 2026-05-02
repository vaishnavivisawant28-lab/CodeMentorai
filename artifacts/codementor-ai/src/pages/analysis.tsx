import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useGetAnalysis, getGetAnalysisQueryKey, getListAnalysesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import MarkdownRenderer from "@/components/markdown-renderer";
import LanguageBadge from "@/components/language-badge";
import StatusBadge from "@/components/status-badge";
import { useStreamAnalysis } from "@/hooks/use-stream-analysis";
import { ArrowLeft, Sparkles, Code2, AlertTriangle, Zap, Copy, Check, RotateCcw } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const analysisId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("explanation");
  const [autoStarted, setAutoStarted] = useState(false);

  const { data: analysis, isLoading } = useGetAnalysis(analysisId, {
    query: {
      queryKey: getGetAnalysisQueryKey(analysisId),
      enabled: !!analysisId,
      refetchInterval: (data) => {
        return data?.status === "analyzing" ? 2000 : false;
      },
    },
  });

  const { content: streamContent, isStreaming, error: streamError, startStream, stopStream } = useStreamAnalysis(analysisId);

  // Auto-start analysis if status is pending
  useEffect(() => {
    if (!autoStarted && analysis?.status === "pending" && !isStreaming) {
      setAutoStarted(true);
      startStream();
    }
  }, [analysis?.status, autoStarted, isStreaming, startStream]);

  const handleCopyCode = async () => {
    if (analysis?.code) {
      await navigator.clipboard.writeText(analysis.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleReanalyze = () => {
    setAutoStarted(false);
    queryClient.invalidateQueries({ queryKey: getGetAnalysisQueryKey(analysisId) });
    queryClient.invalidateQueries({ queryKey: getListAnalysesQueryKey() });
    startStream();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-shrink-0 h-14 border-b border-border flex items-center px-6 gap-3">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="flex flex-col h-full items-center justify-center" data-testid="error-not-found">
        <AlertTriangle className="h-8 w-8 text-destructive mb-3" />
        <p className="text-sm font-semibold text-foreground mb-1">Analysis not found</p>
        <p className="text-xs text-muted-foreground mb-4">This analysis may have been deleted.</p>
        <Button size="sm" onClick={() => setLocation("/")} data-testid="button-go-home">Go to workspace</Button>
      </div>
    );
  }

  const showStream = isStreaming && streamContent;
  const hasResults = analysis.explanation || analysis.issues || analysis.optimizations;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 h-14 border-b border-border flex items-center px-6 gap-3">
        <Button
          data-testid="button-back"
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground"
          onClick={() => setLocation("/history")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Code2 className="h-4 w-4 text-primary flex-shrink-0" />
          <h1 className="text-sm font-semibold text-foreground truncate">{analysis.title}</h1>
          <LanguageBadge language={analysis.language} />
          <StatusBadge status={isStreaming ? "analyzing" : analysis.status} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground">
            {formatDistanceToNow(new Date(analysis.createdAt), { addSuffix: true })}
          </span>
          {isStreaming ? (
            <Button data-testid="button-stop" variant="outline" size="sm" className="h-7 text-xs" onClick={stopStream}>
              Stop
            </Button>
          ) : (
            <Button
              data-testid="button-reanalyze"
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5"
              onClick={handleReanalyze}
              disabled={isStreaming}
            >
              <RotateCcw className="h-3 w-3" />
              Re-analyze
            </Button>
          )}
        </div>
      </div>

      {/* Body: split view */}
      <div className="flex-1 overflow-hidden flex">
        {/* Left: Code panel */}
        <div className="w-2/5 flex-shrink-0 border-r border-border flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/20">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Source Code</span>
            <Button
              data-testid="button-copy-code"
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-foreground"
              onClick={handleCopyCode}
            >
              {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
          </div>
          <div className="flex-1 overflow-auto" data-testid="code-panel">
            <SyntaxHighlighter
              style={vscDarkPlus}
              language={analysis.language.toLowerCase().replace(/\+/g, "p").replace(/\s/g, "")}
              showLineNumbers
              customStyle={{
                margin: 0,
                borderRadius: 0,
                fontSize: "12px",
                lineHeight: "1.6",
                height: "100%",
                background: "hsl(224 71% 4%)",
              }}
              lineNumberStyle={{ color: "hsl(215 20% 35%)", fontSize: "11px", minWidth: "2.5em" }}
            >
              {analysis.code}
            </SyntaxHighlighter>
          </div>
        </div>

        {/* Right: Analysis panel */}
        <div className="flex-1 overflow-hidden flex flex-col min-w-0">
          {/* Streaming area or tabs */}
          {showStream ? (
            <div className="flex-1 overflow-y-auto p-5" data-testid="streaming-panel">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-4 w-4 text-primary animate-pulse" />
                <span className="text-sm font-medium text-foreground">Analyzing your code...</span>
              </div>
              <MarkdownRenderer content={streamContent} isStreaming={isStreaming} />
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col">
              <div className="flex-shrink-0 border-b border-border px-4">
                <TabsList className="h-10 bg-transparent rounded-none gap-1 p-0">
                  <TabsTrigger
                    data-testid="tab-explanation"
                    value="explanation"
                    className="text-xs h-10 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:bg-transparent px-3"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                    Explanation
                  </TabsTrigger>
                  <TabsTrigger
                    data-testid="tab-issues"
                    value="issues"
                    className="text-xs h-10 rounded-none border-b-2 border-transparent data-[state=active]:border-destructive data-[state=active]:text-destructive data-[state=active]:bg-transparent px-3"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
                    Issues
                  </TabsTrigger>
                  <TabsTrigger
                    data-testid="tab-optimizations"
                    value="optimizations"
                    className="text-xs h-10 rounded-none border-b-2 border-transparent data-[state=active]:border-yellow-500 data-[state=active]:text-yellow-400 data-[state=active]:bg-transparent px-3"
                  >
                    <Zap className="h-3.5 w-3.5 mr-1.5" />
                    Optimizations
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-y-auto">
                <TabsContent value="explanation" className="m-0 p-5 h-full" data-testid="content-explanation">
                  {analysis.explanation ? (
                    <MarkdownRenderer content={analysis.explanation} />
                  ) : (
                    <EmptyAnalysis
                      icon={<Sparkles className="h-5 w-5 text-muted-foreground" />}
                      message="No explanation yet"
                      action={handleReanalyze}
                    />
                  )}
                </TabsContent>
                <TabsContent value="issues" className="m-0 p-5 h-full" data-testid="content-issues">
                  {analysis.issues ? (
                    <MarkdownRenderer content={analysis.issues} />
                  ) : (
                    <EmptyAnalysis
                      icon={<AlertTriangle className="h-5 w-5 text-muted-foreground" />}
                      message="No issues detected yet"
                      action={handleReanalyze}
                    />
                  )}
                </TabsContent>
                <TabsContent value="optimizations" className="m-0 p-5 h-full" data-testid="content-optimizations">
                  {analysis.optimizations ? (
                    <MarkdownRenderer content={analysis.optimizations} />
                  ) : (
                    <EmptyAnalysis
                      icon={<Zap className="h-5 w-5 text-muted-foreground" />}
                      message="No optimizations yet"
                      action={handleReanalyze}
                    />
                  )}
                </TabsContent>
              </div>
            </Tabs>
          )}

          {/* Error state */}
          {streamError && (
            <div className="flex-shrink-0 border-t border-destructive/30 bg-destructive/10 px-5 py-3 flex items-center gap-2" data-testid="error-stream">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <p className="text-xs text-destructive">{streamError}</p>
              <Button variant="ghost" size="sm" className="ml-auto h-6 text-xs text-destructive" onClick={handleReanalyze}>
                Retry
              </Button>
            </div>
          )}

          {/* Pending / no results state */}
          {!showStream && !hasResults && !streamError && analysis.status === "pending" && (
            <div className="flex-shrink-0 border-t border-border bg-muted/20 px-5 py-4 flex items-center gap-3" data-testid="pending-state">
              <Sparkles className="h-4 w-4 text-primary animate-pulse" />
              <p className="text-xs text-muted-foreground">Starting analysis...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyAnalysis({ icon, message, action }: { icon: React.ReactNode; message: string; action: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-32 text-center" data-testid="empty-analysis">
      <div className="mb-2">{icon}</div>
      <p className="text-xs text-muted-foreground mb-3">{message}</p>
      <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={action} data-testid="button-run-analysis">
        <Sparkles className="h-3 w-3" />
        Run Analysis
      </Button>
    </div>
  );
}
