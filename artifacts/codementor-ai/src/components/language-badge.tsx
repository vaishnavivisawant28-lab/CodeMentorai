import { cn } from "@/lib/utils";

const languageColors: Record<string, string> = {
  JavaScript: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
  TypeScript: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  Python: "bg-green-500/15 text-green-400 border-green-500/20",
  Java: "bg-orange-500/15 text-orange-400 border-orange-500/20",
  "C++": "bg-purple-500/15 text-purple-400 border-purple-500/20",
  Go: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  Rust: "bg-orange-600/15 text-orange-500 border-orange-600/20",
  Ruby: "bg-red-500/15 text-red-400 border-red-500/20",
  PHP: "bg-indigo-500/15 text-indigo-400 border-indigo-500/20",
  Swift: "bg-orange-400/15 text-orange-300 border-orange-400/20",
  Kotlin: "bg-violet-500/15 text-violet-400 border-violet-500/20",
  SQL: "bg-teal-500/15 text-teal-400 border-teal-500/20",
};

interface LanguageBadgeProps {
  language: string;
  className?: string;
}

export default function LanguageBadge({ language, className }: LanguageBadgeProps) {
  const colorClass = languageColors[language] ?? "bg-muted text-muted-foreground border-border";
  return (
    <span
      data-testid={`badge-language-${language}`}
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border font-mono",
        colorClass,
        className
      )}
    >
      {language}
    </span>
  );
}
