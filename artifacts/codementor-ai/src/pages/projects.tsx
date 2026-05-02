import { useState } from "react";
import { useLocation } from "wouter";
import {
  useListProjects,
  useCreateProject,
  useDeleteProject,
  getListProjectsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import LanguageBadge from "@/components/language-badge";
import CodeEditor from "@/components/code-editor";
import { FolderGit2, Plus, Lock, Globe, Trash2, ArrowRight, Search, LogIn, Code2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const LANGUAGES = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "Go", "Rust", "Ruby", "PHP", "Swift", "Kotlin", "SQL",
];

function LoginPrompt({ login }: { login: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 text-center px-6">
      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
        <FolderGit2 className="h-6 w-6 text-primary" />
      </div>
      <h3 className="text-sm font-semibold text-foreground mb-2">Sign in to create projects</h3>
      <p className="text-xs text-muted-foreground mb-4 max-w-xs">
        Save your code snippets as public or private projects. Share public ones with the community.
      </p>
      <Button size="sm" className="gap-1.5" onClick={login}>
        <LogIn className="h-3.5 w-3.5" />Sign in
      </Button>
    </div>
  );
}

export default function ProjectsPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated, login, user } = useAuth();

  const [search, setSearch] = useState("");
  const [showMine, setShowMine] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCode, setNewCode] = useState("// Write your code here\n");
  const [newLang, setNewLang] = useState("JavaScript");
  const [newPublic, setNewPublic] = useState(false);

  const { data, isLoading } = useListProjects(
    { limit: 50, offset: 0, mine: showMine && isAuthenticated },
    { query: { queryKey: getListProjectsQueryKey({ limit: 50, offset: 0, mine: showMine && isAuthenticated }) } }
  );

  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();

  const filtered = data?.projects.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.language.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const handleCreate = () => {
    if (!newTitle.trim() || !newCode.trim()) {
      toast({ variant: "destructive", title: "Title and code are required" });
      return;
    }
    createProject.mutate(
      { data: { title: newTitle, description: newDesc || undefined, code: newCode, language: newLang, isPublic: newPublic } },
      {
        onSuccess: (project) => {
          queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
          setShowCreate(false);
          setNewTitle(""); setNewDesc(""); setNewCode("// Write your code here\n"); setNewPublic(false);
          toast({ title: "Project created" });
          setLocation(`/projects/${project.id}`);
        },
        onError: () => toast({ variant: "destructive", title: "Failed to create project" }),
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteProject.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
          toast({ title: "Project deleted" });
          setDeleteId(null);
        },
        onError: () => { toast({ variant: "destructive", title: "Failed to delete" }); setDeleteId(null); },
      }
    );
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border">
        <div className="flex items-center gap-3 px-3 md:px-6 h-12 md:h-14">
          <FolderGit2 className="h-4 w-4 text-primary flex-shrink-0" />
          <h1 className="text-sm font-semibold text-foreground">Repository</h1>

          {/* Desktop: filter pills + search + button inline */}
          <div className="hidden md:flex items-center gap-3 ml-auto">
            {isAuthenticated && (
              <div className="flex items-center gap-1 border border-border rounded-md px-1.5 py-1">
                <button
                  onClick={() => setShowMine(false)}
                  className={`text-xs px-2 py-0.5 rounded transition-colors ${!showMine ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  All Public
                </button>
                <button
                  onClick={() => setShowMine(true)}
                  className={`text-xs px-2 py-0.5 rounded transition-colors ${showMine ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  Mine
                </button>
              </div>
            )}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-sm w-48 bg-background border-border"
              />
            </div>
            {isAuthenticated ? (
              <Button size="sm" className="h-8 gap-1.5" onClick={() => setShowCreate(true)}>
                <Plus className="h-3.5 w-3.5" />New Project
              </Button>
            ) : (
              <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={login}>
                <LogIn className="h-3.5 w-3.5" />Sign in
              </Button>
            )}
          </div>

          {/* Mobile: just the action button */}
          <div className="md:hidden ml-auto flex items-center gap-2">
            {isAuthenticated ? (
              <Button size="sm" className="h-8 gap-1 text-xs" onClick={() => setShowCreate(true)}>
                <Plus className="h-3.5 w-3.5" />New
              </Button>
            ) : (
              <Button size="sm" variant="outline" className="h-8 gap-1 text-xs" onClick={login}>
                <LogIn className="h-3.5 w-3.5" />Sign in
              </Button>
            )}
          </div>
        </div>

        {/* Mobile toolbar row: filter + search */}
        <div className="md:hidden px-3 pb-2 flex items-center gap-2">
          {isAuthenticated && (
            <div className="flex items-center gap-1 border border-border rounded-md px-1 py-0.5">
              <button
                onClick={() => setShowMine(false)}
                className={`text-[11px] px-2 py-0.5 rounded transition-colors ${!showMine ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                Public
              </button>
              <button
                onClick={() => setShowMine(true)}
                className={`text-[11px] px-2 py-0.5 rounded transition-colors ${showMine ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                Mine
              </button>
            </div>
          )}
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm w-full bg-background border-border"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 md:p-6">
        <div className="max-w-4xl mx-auto">
          {!isAuthenticated && !isLoading && data?.projects.length === 0 ? (
            <LoginPrompt login={login} />
          ) : isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="bg-card border border-border rounded-lg p-3 md:p-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded flex-shrink-0" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-48 mb-2" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <Skeleton className="h-5 w-16" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                <Code2 className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">
                {search ? "No matches found" : showMine ? "No projects yet" : "No public projects yet"}
              </h3>
              <p className="text-xs text-muted-foreground mb-4 px-4">
                {search ? `No projects match "${search}"` : "Create your first project to get started."}
              </p>
              {isAuthenticated && !search && (
                <Button size="sm" onClick={() => setShowCreate(true)}>
                  <Plus className="h-3.5 w-3.5 mr-1.5" />Create project
                </Button>
              )}
            </div>
          ) : (
            <>
              <p className="text-[11px] text-muted-foreground mb-3">
                {filtered.length} {filtered.length === 1 ? "project" : "projects"}
                {search && ` matching "${search}"`}
              </p>
              <div className="space-y-2">
                {filtered.map((p) => (
                  <div
                    key={p.id}
                    className="bg-card border border-border rounded-lg p-3 md:p-4 flex items-center gap-3 hover:border-primary/40 transition-colors group cursor-pointer"
                    onClick={() => setLocation(`/projects/${p.id}`)}
                  >
                    <div className="w-8 h-8 md:w-9 md:h-9 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
                      {p.isPublic ? (
                        <Globe className="h-4 w-4 text-green-400" />
                      ) : (
                        <Lock className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.title}</p>
                      {p.description && (
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">{p.description}</p>
                      )}
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {formatDistanceToNow(new Date(p.createdAt), { addSuffix: true })}
                        {" · "}{p.isPublic ? "Public" : "Private"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <LanguageBadge language={p.language} />
                      {p.userId === user?.id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => { e.stopPropagation(); setDeleteId(p.id); }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground hidden sm:block opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create Project Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>Save your code snippet as a project.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Project Title *</Label>
                <Input placeholder="My awesome project" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="h-8 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Language *</Label>
                <Select value={newLang} onValueChange={setNewLang}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description (optional)</Label>
              <Textarea placeholder="What does this code do?" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="text-sm h-16 resize-none" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Code *</Label>
              <div className="h-40 md:h-48 border border-border rounded-md overflow-hidden">
                <CodeEditor value={newCode} language={newLang} onChange={setNewCode} height="100%" />
              </div>
            </div>
            <div className="flex items-center gap-3 py-1">
              <Switch id="public" checked={newPublic} onCheckedChange={setNewPublic} />
              <Label htmlFor="public" className="text-sm cursor-pointer">
                {newPublic ? (
                  <span className="flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-green-400" />Public</span>
                ) : (
                  <span className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-muted-foreground" />Private</span>
                )}
              </Label>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowCreate(false)} className="w-full sm:w-auto">Cancel</Button>
            <Button onClick={handleCreate} disabled={createProject.isPending || !newTitle.trim() || !newCode.trim()} className="gap-1.5 w-full sm:w-auto">
              <Plus className="h-3.5 w-3.5" />
              {createProject.isPending ? "Creating..." : "Create Project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="mx-4 max-w-sm md:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone. The project and all its code will be permanently deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && handleDelete(deleteId)} disabled={deleteProject.isPending} className="bg-destructive hover:bg-destructive/90">
              {deleteProject.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
