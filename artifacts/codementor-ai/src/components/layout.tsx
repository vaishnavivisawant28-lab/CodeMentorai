import { Link, useLocation } from "wouter";
import { Code2, History, Sparkles, ChevronRight, FolderGit2, LogIn, LogOut, User, Hammer } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@workspace/replit-auth-web";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

declare const __BUILD_MAJOR__: number;
declare const __BUILD_MINOR__: number;
declare const __BUILD_PATCH__: number;
declare const __BUILD_NUMBER__: number;
declare const __BUILD_DATE__: string;

const BUILD_VERSION = `${__BUILD_MAJOR__}.${__BUILD_MINOR__}.${__BUILD_PATCH__}`;
const BUILD_NUMBER = __BUILD_NUMBER__;
const BUILD_DATE = __BUILD_DATE__;

interface NavItemProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
}

function NavItem({ href, icon, label, active }: NavItemProps) {
  return (
    <Link href={href}>
      <div
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-150 cursor-pointer group",
          active
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:text-foreground hover:bg-accent"
        )}
      >
        <span className={cn("transition-colors", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")}>
          {icon}
        </span>
        <span>{label}</span>
        {active && <ChevronRight className="ml-auto h-3 w-3 text-primary" />}
      </div>
    </Link>
  );
}

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { user, isAuthenticated, isLoading, login, logout } = useAuth();

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"
    : "U";

  const builtAt = BUILD_DATE
    ? new Date(BUILD_DATE).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "–";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
        {/* Logo */}
        <div className="h-14 flex items-center px-4 border-b border-sidebar-border">
          <Link href="/">
            <div className="flex items-center gap-2.5 cursor-pointer">
              <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground leading-none">CodeMentor</p>
                <p className="text-[10px] text-primary font-medium leading-none mt-0.5">AI</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2 mt-1">Analyze</p>
          <NavItem href="/" icon={<Code2 className="h-4 w-4" />} label="Workspace" active={location === "/"} />
          <NavItem href="/history" icon={<History className="h-4 w-4" />} label="History" active={location === "/history"} />

          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2 mt-4">Repository</p>
          <NavItem href="/projects" icon={<FolderGit2 className="h-4 w-4" />} label="Projects" active={location.startsWith("/projects")} />
        </nav>

        {/* Build badge */}
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="mx-3 mb-2 flex items-center gap-1.5 px-2 py-1 rounded bg-muted/40 border border-border/40 cursor-default select-none">
                <Hammer className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                <span className="text-[10px] font-mono text-muted-foreground truncate">
                  v{BUILD_VERSION} <span className="text-primary font-semibold">#{BUILD_NUMBER}</span>
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs">
              <p className="font-semibold">v{BUILD_VERSION} build {BUILD_NUMBER}</p>
              <p className="text-muted-foreground">Built {builtAt}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Footer: auth */}
        <div className="p-3 pt-0 border-t border-sidebar-border">
          {isLoading ? (
            <div className="h-9 rounded-md bg-muted animate-pulse" />
          ) : isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full h-9 px-2 justify-start gap-2 text-sm">
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={user.profileImageUrl ?? undefined} />
                    <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">{initials}</AvatarFallback>
                  </Avatar>
                  <span className="truncate text-foreground font-medium">
                    {user.firstName ?? user.email ?? "Account"}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="top" className="w-48">
                <DropdownMenuItem className="gap-2 text-xs text-muted-foreground" disabled>
                  <User className="h-3.5 w-3.5" />
                  {user.email ?? user.id}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="gap-2 text-destructive" onClick={logout}>
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="outline" size="sm" className="w-full h-8 text-xs gap-1.5" onClick={login}>
              <LogIn className="h-3.5 w-3.5" />
              Sign in
            </Button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-hidden flex flex-col min-w-0">
        {children}
      </main>
    </div>
  );
}
