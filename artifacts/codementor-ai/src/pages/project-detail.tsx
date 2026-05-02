import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetProject,
  useUpdateProject,
  getGetProjectQueryKey,
  getListProjectsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import CodeEditor from "@/components/code-editor";
import OutputPanel from "@/components/output-panel";
import LanguageBadge from "@/components/language-badge";
import { ArrowLeft, Globe, Lock, Edit3, Save, X, Play, Copy, Check, AlertTriangle, Sparkles } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editPublic, setEditPublic] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [showOutput, setShowOutput] = useState(false);
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);

  const { data: project, isLoading } = useGetProject(projectId, {
    query: { queryKey: getGetProjectQueryKey(projectId), enabled: !!projectId },
  });
  const updateProject = useUpdateProject();

  const isOwner = user?.id === project?.userId;

  useEffect(() => {
    if (project && !isEditing) {
      setEditTitle(project.title);
      setEditDesc(project.description ?? "");
      setEditCode(project.code);
      setEditPublic(project.isPublic);
    }
  }, [project, isEditing]);

  const handleSave = () => {
    if (!editTitle.trim() || !editCode.trim()) return;
    updateProject.mutate(
      { id: projectId, data: { title: editTitle, description: editDesc || undefined, code: editCode, isPublic: editPublic } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
          queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
          setIsEditing(false);
          toast({ title: "Project saved" });
        },
        onError: () => toast({ variant: "destructive", title: "Failed to save" }),
      }
    );
  };

  const handleCopy = async () => {
    const code = isEditing ? editCode : project?.code;
    if (code) {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRun = async () => {
    const code = isEditing ? editCode : project?.code;
    if (!code || !project) return;
    setIsRunning(true);
    setShowOutput(true);
    setExecResult(null);
    try {
      const res = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language: project.language }),
      });
      setExecResult(await res.json());
    } catch {
      setExecResult({ stdout: "", stderr: "Failed to connect to execution service.", exitCode: 1, timedOut: false });
    } finally {
      setIsRunning(false);
    }
  };

  const handleAnalyze = () => {
    if (!project) return;
    const params = new URLSearchParams({ code: project.code, language: project.language, title: project.title });
    setLocation(`/?prefill=${encodeURIComponent(JSON.stringify({ code: project.code, language: project.language, title: project.title }))}`);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="h-14 border-b border-border flex items-center px-6 gap-3">
          <Skeleton className="h-4 w-4" /><Skeleton className="h-4 w-48" />
        </div>
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-col h-full items-center justify-center">
        <AlertTriangle className="h-8 w-8 text-destructive mb-3" />
        <p className="text-sm font-semibold text-foreground mb-1">Project not found</p>
        <p className="text-xs text-muted-foreground mb-4">This project may be private or deleted.</p>
        <Button size="sm" onClick={() => setLocation("/projects")}>Back to projects</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 h-14 border-b border-border flex items-center px-4 gap-3">
        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => setLocation("/projects")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {isEditing ? (
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="h-7 text-sm font-semibold max-w-xs bg-background"
            />
          ) : (
            <h1 className="text-sm font-semibold text-foreground truncate">{project.title}</h1>
          )}
          <LanguageBadge language={project.language} />
          <Badge variant="outline" className={`text-[10px] h-4 px-1.5 ${project.isPublic ? "border-green-500/30 text-green-400" : "border-border text-muted-foreground"}`}>
            {project.isPublic ? <><Globe className="h-2.5 w-2.5 mr-1" />Public</> : <><Lock className="h-2.5 w-2.5 mr-1" />Private</>}
          </Badge>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[11px] text-muted-foreground hidden md:block">
            {formatDistanceToNow(new Date(project.createdAt), { addSuffix: true })}
          </span>
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={handleRun} disabled={isRunning}>
            <Play className="h-3 w-3" />Run
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={handleCopy}>
            {copied ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={handleAnalyze}>
            <Sparkles className="h-3 w-3" />Analyze
          </Button>
          {isOwner && !isEditing && (
            <Button size="sm" className="h-7 text-xs gap-1.5" onClick={() => setIsEditing(true)}>
              <Edit3 className="h-3 w-3" />Edit
            </Button>
          )}
          {isOwner && isEditing && (
            <>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5 text-destructive border-destructive/30" onClick={() => { setIsEditing(false); setEditCode(project.code); }}>
                <X className="h-3 w-3" />Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs gap-1.5" onClick={handleSave} disabled={updateProject.isPending}>
                <Save className="h-3 w-3" />{updateProject.isPending ? "Saving..." : "Save"}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex">
        {/* Left: meta + code */}
        <div className="w-2/5 flex-shrink-0 border-r border-border flex flex-col overflow-hidden">
          {/* Description */}
          {(isEditing || project.description) && (
            <div className="flex-shrink-0 px-4 py-3 border-b border-border">
              {isEditing ? (
                <div className="space-y-2">
                  <Textarea
                    placeholder="Project description..."
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="text-sm h-16 resize-none bg-background"
                  />
                  <div className="flex items-center gap-2">
                    <Switch id="pub" checked={editPublic} onCheckedChange={setEditPublic} />
                    <Label htmlFor="pub" className="text-xs cursor-pointer">
                      {editPublic ? "Public" : "Private"}
                    </Label>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">{project.description}</p>
              )}
            </div>
          )}

          {/* Code panel */}
          <div className={`flex flex-col overflow-hidden ${showOutput ? "flex-1" : "flex-1"}`}>
            <div className="flex items-center px-3 py-2 border-b border-border bg-muted/20 flex-shrink-0">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                {isEditing ? "✏️ Editing Code" : "Source Code"}
              </span>
            </div>
            <div className={showOutput ? "h-[55%]" : "flex-1"}>
              <CodeEditor
                value={isEditing ? editCode : project.code}
                language={project.language}
                onChange={isEditing ? setEditCode : undefined}
                readOnly={!isEditing}
                height="100%"
              />
            </div>
          </div>

          {/* Output */}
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

        {/* Right: info */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-lg space-y-6">
            <div className="bg-card border border-border rounded-lg p-5 space-y-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Project Details</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-[11px] text-muted-foreground mb-1">Language</p>
                  <LanguageBadge language={project.language} />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground mb-1">Visibility</p>
                  <span className={`text-sm font-medium ${project.isPublic ? "text-green-400" : "text-muted-foreground"}`}>
                    {project.isPublic ? "Public" : "Private"}
                  </span>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground mb-1">Created</p>
                  <p className="text-sm text-foreground">{formatDistanceToNow(new Date(project.createdAt), { addSuffix: true })}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground mb-1">Lines</p>
                  <p className="text-sm text-foreground">{project.code.split("\n").length}</p>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-lg p-5">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Actions</h3>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2 h-9 text-sm" onClick={handleRun}>
                  <Play className="h-4 w-4" />Run code
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 h-9 text-sm" onClick={handleAnalyze}>
                  <Sparkles className="h-4 w-4 text-primary" />Analyze with AI
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 h-9 text-sm" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied!" : "Copy code"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
