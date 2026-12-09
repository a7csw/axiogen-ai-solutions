import { Mic, PhoneOff, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CallStatus } from "@/hooks/useNovaCall";

type Props = {
  status: CallStatus;
  duration: number;
  onStart: () => void;
  onEnd: () => void;
};

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

const CallPanel = ({ status, duration, onStart, onEnd }: Props) => {
  const { t } = useTranslation();

  const isConnecting = status === "connecting";
  const isActive = status === "active";
  const isEnded = status === "ended";

  const buttonLabel =
    isConnecting
      ? t("demo.novaDent.callButton.connecting")
      : isActive
        ? t("demo.novaDent.callButton.active")
        : isEnded
          ? t("demo.novaDent.callButton.ended")
          : t("demo.novaDent.callButton.idle");

  const statusText =
    status === "idle"
      ? t("demo.novaDent.callStatus.idle")
      : status === "connecting"
        ? t("demo.novaDent.callStatus.connecting")
        : status === "active"
          ? t("demo.novaDent.callStatus.active")
          : t("demo.novaDent.callStatus.ended");

  return (
    <div className="flex flex-col items-center justify-center gap-6 rounded-[1.5rem] border border-border bg-surface-1 p-8">
      <div className="relative">
        {isActive && (
          <span className="ring-pulse absolute inset-0 rounded-full border border-heading/40" aria-hidden />
        )}
        <button
          type="button"
          onClick={isActive ? onEnd : onStart}
          disabled={isConnecting}
          aria-label={buttonLabel}
          className={cn(
            "pressable relative flex h-32 w-32 items-center justify-center rounded-full disabled:cursor-wait disabled:opacity-80",
            isActive
              ? "border-2 border-heading bg-transparent text-heading hover:bg-muted"
              : "bg-primary text-primary-foreground hover:bg-primary/85",
          )}
        >
          {isConnecting ? (
            <Loader2 className="h-12 w-12 animate-spin" />
          ) : isActive ? (
            <PhoneOff className="h-12 w-12" />
          ) : (
            <Mic className="h-12 w-12" />
          )}
        </button>
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <p className="font-display text-step-3 text-heading">{buttonLabel}</p>
        <p role="status" className="text-sm text-muted-foreground">{statusText}</p>
      </div>

      {(isActive || isEnded) && (
        <Badge variant="outline" className="border-border-strong px-3 py-1 text-sm text-heading">
          <span className="tabular-nums">{formatDuration(duration)}</span>
        </Badge>
      )}

      {isActive && (
        <Button variant="outline" size="sm" onClick={onEnd} className="mt-1">
          <PhoneOff aria-hidden />
          {t("demo.novaDent.endCallButton")}
        </Button>
      )}
    </div>
  );
};

export default CallPanel;
