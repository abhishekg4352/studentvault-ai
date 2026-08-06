import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLibraryResource, getRelatedResources } from "@/lib/library/resources";
import { buildLibraryOverview } from "@/lib/library/collections";
import { ResourceDetailClient } from "@/components/library/resource-detail-client";

export const metadata = {
  title: "Resource | StudentVault",
};

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ResourceDetailPage({ params }: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const resource = await getLibraryResource(user.id, id);
  if (!resource) notFound();

  const [related, overview] = await Promise.all([
    getRelatedResources(user.id, resource, 6),
    buildLibraryOverview(user.id, resource.education_level).catch(() => null),
  ]);

  const recommendations =
    overview?.recommendations.filter((r) => r.id !== resource.id).slice(0, 4) ?? [];

  const shareUrl = `/vault/${resource.id}`;

  return (
    <ResourceDetailClient
      resource={resource}
      related={related}
      recommendations={recommendations}
      shareUrl={shareUrl}
    />
  );
}
