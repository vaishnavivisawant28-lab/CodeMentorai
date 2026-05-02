import { useState } from "react";
import { useLocation } from "wouter";
import {
  useCreateAnalysis,
  useGetAnalysisStats,
  useGetRecentAnalyses,
  getGetAnalysisStatsQueryKey,
  getGetRecentAnalysesQueryKey,
  getListAnalysesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import LanguageBadge from "@/components/language-badge";
import StatusBadge from "@/components/status-badge";
import CodeEditor from "@/components/code-editor";
import { Sparkles, Code2, ArrowRight, TrendingUp, CheckCircle2, Clock, Layers } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const LANGUAGES = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "Go", "Rust", "Ruby", "PHP", "Swift", "Kotlin", "SQL",
];

const PLACEHOLDER_CODE: Record<string, string> = {
  JavaScript: `function fetchUserData(userId) {
  var data = null;
  $.ajax({
    url: '/api/users/' + userId,
    async: false,
    success: function(response) {
      data = response;
    }
  });
  return data;
}

// Usage
var user = fetchUserData(req.query.userId);
console.log(user.name);`,
  Python: `import pickle
import subprocess

def process_data(user_input):
    data = pickle.loads(user_input)
    result = subprocess.call('echo ' + data['cmd'], shell=True)
    return result

def get_users(db, search):
    query = "SELECT * FROM users WHERE name = '" + search + "'"
    return db.execute(query)`,
  TypeScript: `interface Config {
  apiKey: string;
  baseUrl: string;
}

async function makeRequest(config: Config, endpoint: string, userId: any) {
  const url = config.baseUrl + endpoint + '?id=' + userId;
  const response = await fetch(url, {
    headers: { 'Authorization': config.apiKey }
  });
  const data = await response.json();
  return data;
}`,
};

export default function WorkspacePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [code, setCode] = useState(PLACEHOLDER_CODE["JavaScript"]);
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
      toast({ variant: "destructive", title: "No code provided", description: "Write or paste some code to analyze." });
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
    if (PLACEHOLDER_CODE[lang] && (!code.trim() || Object.values(PLACEHOLDER_CODE).includes(code))) {
      setCode(PLACEHOLDER_CODE[lang]);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 h-12 md:h-14 border-b border-border flex items-center px-3 md:px-6 gap-3">
        <Code2 className="h-4 w-4 text-primary flex-shrink-0" />
        <h1 className="text-sm font-semibold text-foreground">Workspace</h1>
        <span className="hidden sm:block text-[11px] text-muted-foreground border border-border rounded px-2 py-0.5 truncate">
          Paste buggy code → get errors, root causes & fixes
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto p-3 md:p-6 space-y-4">

          {/* Stats Row — 2 cols on mobile, 4 on desktop */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
            {statsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-card border border-border rounded-lg p-3 md:p-4">
                  <Skeleton className="h-3 w-12 mb-2" />
                  <Skeleton className="h-6 w-8" />
                </div>
              ))
            ) : (
              <>
                <div className="bg-card border border-border rounded-lg p-3 md:p-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Layers className="h-3 w-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Total</span>
                  </div>
                  <p className="text-xl md:text-2xl font-bold text-foreground">{stats?.total ?? 0}</p>
                </div>
                <div className="bg-card border border-border rounded-lg p-3 md:p-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <CheckCircle2 className="h-3 w-3 text-green-400" />
                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Done</span>
                  </div>
                  <p className="text-xl md:text-2xl font-bold text-foreground">{stats?.completed ?? 0}</p>
                </div>
                <div className="bg-card border border-border rounded-lg p-3 md:p-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Pending</span>
                  </div>
                  <p className="text-xl md:text-2xl font-bold text-foreground">{stats?.pending ?? 0}</p>
                </div>
                <div className="bg-card border border-border rounded-lg p-3 md:p-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <TrendingUp className="h-3 w-3 text-primary" />
                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">This Week</span>
                  </div>
                  <p className="text-xl md:text-2xl font-bold text-foreground">{stats?.recentCount ?? 0}</p>
                </div>
              </>
            )}
          </div>

          {/* Main Editor Panel */}
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            {/* Top bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 px-3 py-2.5 border-b border-border bg-muted/30">
              <Input
                placeholder="Analysis title (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="flex-1 h-8 text-sm bg-background border-border"
              />
              <Select value={language} onValueChange={handleLanguageChange}>
                <SelectTrigger className="w-full sm:w-36 h-8 text-sm bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((lang) => (
                    <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Monaco editor — shorter on mobile */}
            <div className="h-52 md:h-72">
              <CodeEditor
                value={code}
                language={language}
                onChange={setCode}
                height="100%"
              />
            </div>

            {/* Footer */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-3 py-2.5 border-t border-border bg-muted/20">
              <p className="text-[10px] md:text-[11px] text-muted-foreground leading-snug">
                {code.length > 0
                  ? `${code.split("\n").length} lines · ${code.length} chars`
                  : "Paste or write code above"}
              </p>
              <Button
                onClick={handleSubmit}
                disabled={createAnalysis.isPending || !code.trim()}
                size="sm"
                className="gap-2 h-8 w-full sm:w-auto"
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
                <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setLocation("/history")}>
                  View all <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
              <div className="space-y-2">
                {recentLoading
                  ? Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="bg-card border border-border rounded-lg p-3">
                        <Skeleton className="h-4 w-48 mb-2" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    ))
                  : recent?.analyses.map((a) => (
                      <div
                        key={a.id}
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
                        <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                          <LanguageBadge language={a.language} />
                          <StatusBadge status={a.status} />
                          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground hidden sm:block opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          )}

          {/* Language distribution */}
          {stats?.byLanguage && stats.byLanguage.length > 0 && (
            <div className="bg-card border border-border rounded-lg p-3 md:p-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Language Distribution</h3>
              <div className="flex flex-wrap gap-2">
                {stats.byLanguage.map((item) => (
                  <div key={item.language} className="flex items-center gap-1.5">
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
