"use client";

import { useMemo, useState } from "react";
import { Download, FileStack, Search, Trash2 } from "lucide-react";
import { deletePaper, incrementDownload } from "@/app/(app)/papers/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAPER_TYPES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { PreviousPaper } from "@/lib/supabase/types";

export function PapersHub({ papers }: { papers: PreviousPaper[] }) {
  const [items, setItems] = useState(papers);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const subjects = useMemo(
    () => [...new Set(items.map((p) => p.subject))].sort(),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((paper) => {
      const matchesSearch =
        !search ||
        paper.title.toLowerCase().includes(search.toLowerCase()) ||
        paper.subject.toLowerCase().includes(search.toLowerCase()) ||
        paper.course_code?.toLowerCase().includes(search.toLowerCase());
      const matchesSubject = subjectFilter === "all" || paper.subject === subjectFilter;
      const matchesType = typeFilter === "all" || paper.exam_type === typeFilter;
      return matchesSearch && matchesSubject && matchesType;
    });
  }, [items, search, subjectFilter, typeFilter]);

  async function handleDownload(paper: PreviousPaper) {
    if (!paper.storage_path) return;
    const supabase = createClient();
    const { data } = await supabase.storage.from("papers").createSignedUrl(paper.storage_path, 3600);
    if (data?.signedUrl) {
      await incrementDownload(paper.id);
      window.open(data.signedUrl, "_blank");
    }
  }

  async function handleDelete(paper: PreviousPaper) {
    if (!confirm(`Delete "${paper.title}"?`)) return;
    const result = await deletePaper(paper.id, paper.storage_path);
    if (!result?.error) {
      setItems((prev) => prev.filter((p) => p.id !== paper.id));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search papers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={subjectFilter} onValueChange={setSubjectFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Subject" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All subjects</SelectItem>
            {subjects.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Exam type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {PAPER_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FileStack className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-medium">No papers found</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Upload a past paper or adjust your filters
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((paper) => (
            <Card key={paper.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium">{paper.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{paper.subject}</p>
                  </div>
                  <Badge variant="secondary">
                    {paper.exam_type.charAt(0).toUpperCase() + paper.exam_type.slice(1)}
                  </Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {paper.course_code && <span>{paper.course_code}</span>}
                  {paper.year && <span>{paper.year}</span>}
                  {paper.semester && <span>{paper.semester}</span>}
                  <span>{paper.download_count} downloads</span>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" onClick={() => handleDownload(paper)}>
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(paper)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
