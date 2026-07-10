import { AttendanceCalculator } from "@/components/tools/attendance-calculator";

export default function AttendancePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance Calculator</h1>
        <p className="mt-2 text-muted-foreground">
          Track your attendance percentage and find out how many classes you can safely miss
        </p>
      </div>
      <AttendanceCalculator />
    </div>
  );
}
