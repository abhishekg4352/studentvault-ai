import { PomodoroTimer } from "@/components/tools/pomodoro-timer";

export const metadata = {
  title: "Pomodoro Timer | StudentVault",
  description:
    "Boost focus with a Pomodoro study timer — 25-minute focus sessions with short and long breaks.",
};

export default function PomodoroPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Pomodoro Timer</h1>
        <p className="mt-2 text-muted-foreground">
          Stay focused with timed study sessions and breaks — a classic technique for deep work
        </p>
      </div>
      <PomodoroTimer />
    </div>
  );
}
