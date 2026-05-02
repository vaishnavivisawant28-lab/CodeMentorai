import { useState } from "react";
import { useLocation } from "wouter";
import { useListAnalyses, useDeleteAnalysis, getListAnalysesQueryKey, getGetAnalysisStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import LanguageBadge from "@/components/language-badge";
import StatusBadge from "@/components/status-badge";
import { History, Search, Trash2, ArrowRight, Code2, Plus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function HistoryPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data, isLoading } = useListAnalyses(
    { limit: 50, offset: 0 },
    { query: { queryKey: getListAnalysesQueryKey({ limit: 50, offset: 0 }) } }
  );
  const deleteAnalysis = useDeleteAnalysis();

  const filtered = data?.analyses.filter((a) =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.language.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const handleDelete = (id: number) => {
    deleteAnalysis.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAnalysesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAnalysisStatsQueryKey() });
          toast({ title: "Analysis deleted" });
          setDeleteId(null);
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to delete" });
          setDeleteId(null);
        },
      }
    );
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 h-14 border-b border-border flex items-center px-6 gap-4">
        <History className="h-4 w-4 text-primary" />
        <h1 className="text-sm font-semibold text-foreground">Analysis History</h1>
        <div className="ml-auto flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="Search analyses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm w-56 bg-background border-border"
            />
          </div>
          <Button
            data-testid="button-new-analysis"
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => setLocation("/")}
          >
            <Plus className="h-3.5 w-3.5" />
            New Analysis
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-card border border-border rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-4 w-4" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-48 mb-2" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center" data-testid="empty-state">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                <Code2 className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">
                {search ? "No matches found" : "No analyses yet"}
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                {search
                  ? `No analyses match "${search}"`
                  : "Analyze your first code snippet to get started."}
              </p>
              {!search && (
                <Button size="sm" onClick={() => setLocation("/")} data-testid="button-start">
                  <Plus className="h-3.5 w-3.5 mr-1.5" />
                  Start analyzing
                </Button>
              )}
            </div>
          ) : (
            <>
              <p className="text-[11px] text-muted-foreground mb-3">
                {filtered.length} {filtered.length === 1 ? "analysis" : "analyses"}
                {search && ` matching "${search}"`}
              </p>
              <div className="space-y-2">
                {filtered.map((a) => (
                  <div
                    key={a.id}
                    data-testid={`card-analysis-${a.id}`}
                    className="bg-card border border-border rounded-lg p-4 flex items-center gap-4 hover:border-primary/40 transition-colors group"
                  >
                    <Code2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setLocation(`/analysis/${a.id}`)}>
                      <p className="text-sm font-medium text-foreground truncate">{a.title}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <LanguageBadge language={a.language} />
                      <StatusBadge status={a.status} />
                      <Button
                        data-testid={`button-delete-${a.id}`}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => { e.stopPropagation(); setDeleteId(a.id); }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        data-testid={`button-view-${a.id}`}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => setLocation(`/analysis/${a.id}`)}
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Delete Confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete analysis?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The analysis and all its results will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-delete"
              onClick={() => deleteId && handleDelete(deleteId)}
              disabled={deleteAnalysis.isPending}
              className="bg-destructive hover:bg-destructive/90"
            >
              {deleteAnalysis.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
