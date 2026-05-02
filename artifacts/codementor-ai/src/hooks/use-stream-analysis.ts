import { useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetAnalysisQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface StreamResult {
  content: string;
  isStreaming: boolean;
  error: string | null;
}

export function useStreamAnalysis(analysisId: number | null) {
  const [streamData, setStreamData] = useState<StreamResult>({
    content: "",
    isStreaming: false,
    error: null,
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const abortControllerRef = useRef<AbortController | null>(null);

  const startStream = useCallback(async () => {
    if (!analysisId) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setStreamData({ content: "", isStreaming: true, error: null });

    try {
      const response = await fetch(`/api/openai/analyses/${analysisId}/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ focusArea: "all" }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`Failed to start analysis stream: ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;

        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.slice(6);
              if (dataStr === "[DONE]") {
                continue;
              }

              try {
                const data = JSON.parse(dataStr);
                
                if (data.error) {
                  throw new Error(data.error);
                }

                if (data.done) {
                  // Stream finished successfully
                  setStreamData((prev) => ({ ...prev, isStreaming: false }));
                  queryClient.invalidateQueries({
                    queryKey: getGetAnalysisQueryKey(analysisId),
                  });
                  return;
                }

                if (data.content) {
                  setStreamData((prev) => ({
                    ...prev,
                    content: prev.content + data.content,
                  }));
                }
              } catch (e) {
                // Ignore parse errors for incomplete chunks
                console.error("Parse error", e, dataStr);
              }
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        return;
      }
      console.error("Stream error:", err);
      setStreamData((prev) => ({
        ...prev,
        isStreaming: false,
        error: err.message || "Failed to analyze code",
      }));
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: err.message || "Failed to connect to the analysis stream.",
      });
    } finally {
      abortControllerRef.current = null;
    }
  }, [analysisId, queryClient, toast]);

  const stopStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setStreamData((prev) => ({ ...prev, isStreaming: false }));
    }
  }, []);

  return { ...streamData, startStream, stopStream };
}
