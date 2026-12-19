import { AlertCircle, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorBanner({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Try again",
  className,
}: ErrorBannerProps) {
  return (
    <Alert variant="destructive" className={cn("border-danger/35 bg-danger/10", className)}>
      <AlertCircle className="h-4 w-4" aria-hidden="true" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <AlertTitle className="text-danger">{title}</AlertTitle>
          <AlertDescription className="text-danger/90">{message}</AlertDescription>
        </div>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="shrink-0 border-danger/40 bg-card text-danger hover:bg-danger/10 hover:text-danger"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{retryLabel}</span>
          </Button>
        )}
      </div>
    </Alert>
  );
}
