"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface QuizCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function QuizCard({ children, className, delay = 0 }: QuizCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay }}
    >
      <Card
        className={cn(
          "border-border/50 bg-background/60 backdrop-blur-md",
          className
        )}
      >
        <CardContent className="p-6">{children}</CardContent>
      </Card>
    </motion.div>
  );
}
