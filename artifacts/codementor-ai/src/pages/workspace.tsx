import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateAnalysis, useGetAnalysisStats, useGetRecentAnalyses, getGetAnalysisStatsQueryKey, getGetRecentAnalysesQueryKey, getListAnalysesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import LanguageBadge from "@/components/language-badge";
import StatusBadge from "@/components/status-badge";
import { Sparkles, Code2, ArrowRight, TrendingUp, CheckCircle2, Clock, Layers } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const LANGUAGES = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "Go", "Rust", "Ruby", "PHP", "Swift", "Kotlin", "SQL",
];

const PLACEHOLDER_CODE: Record<string, string> = {
  JavaScript: `function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}`,
  Python: `def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge(left, right)`,
  TypeScript: `interface ApiResponse<T> {
  data: T;
  error?: string;
  status: number;
}

async function fetchData<T>(url: string): Promise<ApiResponse<T>> {
  const res = await fetch(url);
  const data = await res.json();
  return { data, status: res.status };
}`,
};

export default function WorkspacePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("JavaScript");

  const createAnalysis = useCreateAnalysis();
  const { data: stats, isLoading: statsLoading } = useGetAnalysisStats({
    query: { queryKey: getGetAnalysisStatsQueryKey() },
  });
  const { data: recent, isLoading: recentLoading } = useGetRecentAnalyses(
    { limit: 3 },
    { query: { queryKey: getGetRecentAnalysesQueryKey({ limit: 3 }) } }
  );

  const handleSubmit = async () => {
    if (!code.trim()) {
      toast({ variant: "destructive", title: "No code provided", description: "Paste some code to analyze." });
      return;
    }
    const analysisTitle = title.trim() || `${language} Analysis`;

    createAnalysis.mutate(
      { data: { title: analysisTitle, code, language } },
      {
        onSuccess: (analysis) => {
          queryClient.invalidateQueries({ queryKey: getGetAnalysisStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecentAnalysesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListAnalysesQueryKey() });
          setLocation(`/analysis/${analysis.id}`);
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to create analysis", description: "Please try again." });
        },
      }
    );
  };

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    if (!code.trim() && PLACEHOLDER_CODE[lang]) {
      setCode(PLACEHOLDER_CODE[lang]);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 h-14 border-b border-border flex items-center px-6 gap-4">
        <Code2 className="h-4 w-4 text-primary" />
        <h1 className="text-sm font-semibold text-foreground">Code Analysis Workspace</h1>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto p-6 space-y-6">
          {/* Stats Row */}
          <div className="grid grid-cols-4 gap-3">
            {statsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-card border border-border rounded-lg p-4">
                  <Skeleton className="h-4 w-16 mb-2" />
                  <Skeleton className="h-6 w-10" />
                </div>
              ))
            ) : (
              <>
                <div className="bg-card border border-border rounded-lg p-4" data-testid="stat-total">
                  <div className="flex items-center gap-2 mb-1">
                    <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">Total</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{stats?.total ?? 0}</p>
                </div>
                <div className="bg-card border border-border rounded-lg p-4" data-testid="stat-completed">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">Completed</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{stats?.completed ?? 0}</p>
                </div>
                <div className="bg-card border border-border rounded-lg p-4" data-testid="stat-pending">
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">Pending</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{stats?.pending ?? 0}</p>
                </div>
                <div className="bg-card border border-border rounded-lg p-4" data-testid="stat-recent">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">This Week</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{stats?.recentCount ?? 0}</p>
                </div>
              </>
            )}
          </div>

          {/* Main Input Panel */}
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            {/* Top bar */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-muted/30">
              <Input
                data-testid="input-title"
                placeholder="Analysis title (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="flex-1 h-8 text-sm bg-background border-border"
              />
              <Select value={language} onValueChange={handleLanguageChange}>
                <SelectTrigger data-testid="select-language" className="w-36 h-8 text-sm bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((lang) => (
                    <SelectItem key={lang} value={lang} data-testid={`option-language-${lang}`}>
                      {lang}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Code editor */}
            <div className="relative">
              <textarea
                data-testid="textarea-code"
                className="code-editor w-full min-h-64 bg-background text-foreground p-4 border-0 outline-none focus:ring-0 placeholder:text-muted-foreground/50"
                placeholder={`Paste your ${language} code here...`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
              />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20">
              <p className="text-[11px] text-muted-foreground">
                {code.length > 0 ? `${code.split("\n").length} lines · ${code.length} chars` : "Paste code above to get started"}
              </p>
              <Button
                data-testid="button-analyze"
                onClick={handleSubmit}
                disabled={createAnalysis.isPending || !code.trim()}
                size="sm"
                className="gap-2 h-8"
              >
                {createAnalysis.isPending ? (
                  <>Submitting...</>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Analyze Code
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Recent Analyses */}
          {(recentLoading || (recent?.analyses && recent.analyses.length > 0)) && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-foreground">Recent Analyses</h2>
                <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setLocation("/history")} data-testid="button-view-all">
                  View all
                  <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
              <div className="space-y-2">
                {recentLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="bg-card border border-border rounded-lg p-3">
                      <Skeleton className="h-4 w-48 mb-2" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  ))
                ) : (
                  recent?.analyses.map((a) => (
                    <div
                      key={a.id}
                      data-testid={`card-recent-${a.id}`}
                      className="bg-card border border-border rounded-lg p-3 flex items-center justify-between hover:border-primary/40 transition-colors cursor-pointer group"
                      onClick={() => setLocation(`/analysis/${a.id}`)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Code2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{a.title}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                        <LanguageBadge language={a.language} />
                        <StatusBadge status={a.status} />
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Language distribution */}
          {stats?.byLanguage && stats.byLanguage.length > 0 && (
            <div className="bg-card border border-border rounded-lg p-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Language Distribution</h3>
              <div className="flex flex-wrap gap-2">
                {stats.byLanguage.map((item) => (
                  <div key={item.language} className="flex items-center gap-1.5" data-testid={`stat-lang-${item.language}`}>
                    <LanguageBadge language={item.language} />
                    <span className="text-xs text-muted-foreground">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
