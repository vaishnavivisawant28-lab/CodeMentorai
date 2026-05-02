import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Code2, History, Sparkles, ChevronRight, FolderGit2,
  LogIn, LogOut, User, Hammer, Menu, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@workspace/replit-auth-web";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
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
  onClick?: () => void;
}

function NavItem({ href, icon, label, active, onClick }: NavItemProps) {
  return (
    <Link href={href} onClick={onClick}>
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

function BottomNavItem({ href, icon, label, active }: NavItemProps) {
  return (
    <Link href={href}>
      <div className={cn(
        "flex flex-col items-center gap-0.5 px-4 py-2 rounded-md transition-colors cursor-pointer",
        active ? "text-primary" : "text-muted-foreground"
      )}>
        <span className="h-5 w-5">{icon}</span>
        <span className="text-[10px] font-medium leading-none">{label}</span>
      </div>
    </Link>
  );
}

interface SidebarContentProps {
  location: string;
  user: { firstName?: string | null; lastName?: string | null; email?: string | null; profileImageUrl?: string | null; id?: string } | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => void;
  logout: () => void;
  onNav?: () => void;
}

function SidebarContent({ location, user, isAuthenticated, isLoading, login, logout, onNav }: SidebarContentProps) {
  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"
    : "U";

  const builtAt = BUILD_DATE
    ? new Date(BUILD_DATE).toLocaleString(undefined, {
        month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : "–";

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="h-14 flex items-center px-4 border-b border-sidebar-border flex-shrink-0">
        <Link href="/" onClick={onNav}>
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
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2 mt-1">Analyze</p>
        <NavItem href="/" icon={<Code2 className="h-4 w-4" />} label="Workspace" active={location === "/"} onClick={onNav} />
        <NavItem href="/history" icon={<History className="h-4 w-4" />} label="History" active={location === "/history"} onClick={onNav} />
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2 mt-4">Repository</p>
        <NavItem href="/projects" icon={<FolderGit2 className="h-4 w-4" />} label="Projects" active={location.startsWith("/projects")} onClick={onNav} />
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

      {/* Auth */}
      <div className="p-3 pt-0 border-t border-sidebar-border flex-shrink-0">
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
    </div>
  );
}

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { user, isAuthenticated, isLoading, login, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarProps: SidebarContentProps = {
    location, user, isAuthenticated, isLoading, login, logout,
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">

      {/* Desktop sidebar — hidden on mobile */}
      <aside className="hidden md:flex w-56 flex-shrink-0 bg-sidebar border-r border-sidebar-border flex-col">
        <SidebarContent {...sidebarProps} />
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 h-12 bg-sidebar border-b border-sidebar-border flex items-center px-3 gap-3">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64 bg-sidebar border-sidebar-border">
            <SidebarContent {...sidebarProps} onNav={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5 text-primary-foreground" />
          </div>
          <p className="text-sm font-bold text-foreground">CodeMentor <span className="text-primary text-[10px] font-medium">AI</span></p>
        </div>

        <div className="ml-auto">
          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={user.profileImageUrl ?? undefined} />
                    <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">
                      {`${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="gap-2 text-xs text-muted-foreground" disabled>
                  <User className="h-3.5 w-3.5" />{user.email ?? user.id}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="gap-2 text-destructive" onClick={logout}>
                  <LogOut className="h-3.5 w-3.5" />Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={login}>
              <LogIn className="h-3 w-3" />Sign in
            </Button>
          )}
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 overflow-hidden flex flex-col min-w-0 pt-12 md:pt-0 pb-14 md:pb-0">
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-sidebar border-t border-sidebar-border flex items-center justify-around px-2 py-1">
        <BottomNavItem href="/" icon={<Code2 className="h-5 w-5" />} label="Workspace" active={location === "/"} />
        <BottomNavItem href="/history" icon={<History className="h-5 w-5" />} label="History" active={location === "/history"} />
        <BottomNavItem href="/projects" icon={<FolderGit2 className="h-5 w-5" />} label="Projects" active={location.startsWith("/projects")} />
      </nav>
    </div>
  );
}
