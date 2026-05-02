import Editor from "@monaco-editor/react";
import { Loader2 } from "lucide-react";

const LANGUAGE_MAP: Record<string, string> = {
  JavaScript: "javascript",
  TypeScript: "typescript",
  Python: "python",
  Java: "java",
  "C++": "cpp",
  Go: "go",
  Rust: "rust",
  Ruby: "ruby",
  PHP: "php",
  Swift: "swift",
  Kotlin: "kotlin",
  SQL: "sql",
};

interface CodeEditorProps {
  value: string;
  language: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  height?: string;
  minimap?: boolean;
}

export default function CodeEditor({
  value,
  language,
  onChange,
  readOnly = false,
  height = "100%",
  minimap = false,
}: CodeEditorProps) {
  const monacoLang = LANGUAGE_MAP[language] ?? "plaintext";

  return (
    <Editor
      height={height}
      language={monacoLang}
      value={value}
      onChange={(v) => onChange?.(v ?? "")}
      theme="vs-dark"
      loading={
        <div className="flex items-center justify-center h-full bg-background">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
      options={{
        readOnly,
        minimap: { enabled: minimap },
        fontSize: 13,
        lineHeight: 22,
        fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, monospace",
        fontLigatures: true,
        scrollBeyondLastLine: false,
        wordWrap: "on",
        padding: { top: 12, bottom: 12 },
        renderLineHighlight: "gutter",
        overviewRulerBorder: false,
        hideCursorInOverviewRuler: true,
        scrollbar: {
          verticalScrollbarSize: 6,
          horizontalScrollbarSize: 6,
        },
        lineNumbers: readOnly ? "off" : "on",
        glyphMargin: false,
        folding: !readOnly,
        automaticLayout: true,
        tabSize: 2,
        contextmenu: !readOnly,
      }}
    />
  );
}
