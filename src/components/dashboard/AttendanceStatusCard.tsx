import { AlertTriangle, CalendarCheck, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface AttendanceData {
  currentPercent: number;
  requiredPercent: number;
  canMiss: number;
  needToAttend: number;
  isSafe: boolean;
}

interface AttendanceStatusCardProps {
  data: AttendanceData | null;
}

export function AttendanceStatusCard({ data }: AttendanceStatusCardProps) {
  if (!data) {
    return null;
  }

  const progressColor = data.isSafe
    ? "bg-emerald-500"
    : "bg-red-500";

  return (
    <Card className={cn(
      "border-border/50",
      !data.isSafe && "border-red-500/30"
    )}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-primary" />
          Attendance Status
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Current</span>
              <span className="font-medium tabular-nums">
                {data.currentPercent.toFixed(1)}%
              </span>
            </div>
            <Progress
              value={data.currentPercent}
              className="h-2"
              indicatorClassName={progressColor}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Required: {data.requiredPercent}%
            </p>
          </div>

          <div className={cn(
            "flex items-start gap-3 rounded-lg border p-3",
            data.isSafe
              ? "border-emerald-500/20 bg-emerald-500/5"
              : "border-red-500/20 bg-red-500/5"
          )}>
            {data.isSafe ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">
                {data.isSafe ? "On track" : "Attention needed"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {data.isSafe
                  ? `You can miss ${data.canMiss} more class${data.canMiss !== 1 ? 'es' : ''} safely`
                  : `Need to attend ${data.needToAttend} more class${data.needToAttend !== 1 ? 'es' : ''}`
                }
              </p>
            </div>
          </div>

          <Button asChild variant="outline" size="sm" className="w-full">
            <Link href="/tools/attendance">
              Open Calculator
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
