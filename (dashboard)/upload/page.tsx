import { Upload } from "lucide-react";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VaultUploadForm } from "@/components/vault/vault-upload-form";

export const metadata = {
  title: "Upload | StudentVault AI",
  description: "Upload study materials to your vault.",
};

export default function UploadPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Upload Document
          </h1>

          <p className="mt-2 text-muted-foreground">
            Upload PDFs, notes and study materials to your AI workspace.
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href="/vault">
            Back to Vault
          </Link>
        </Button>
      </div>

      <Card className="border-border/60 backdrop-blur-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" />
            Upload Study Material
          </CardTitle>
        </CardHeader>

        <CardContent>
          <VaultUploadForm />
        </CardContent>
      </Card>
    </div>
  );
}