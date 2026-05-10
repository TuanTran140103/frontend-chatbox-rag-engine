import OrgDetailClient from "./detail-client";

export default async function OrgDetailPage({
  params,
}: {
  params: Promise<{ ouId: string }>;
}) {
  const { ouId } = await params;
  return <OrgDetailClient ouId={ouId} />;
}
