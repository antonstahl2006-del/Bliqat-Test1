import Link from "next/link";
import { PublicChangeOrderApprovalView } from "@/components/quote/public-change-order-approval-view";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicProjectChangeOrder } from "@/services/projects/public-project-change-order-service";

export default async function ProjectChangeOrderPage({
  params,
}: {
  params: Promise<{ projectId: string; changeOrderId: string }>;
}) {
  const { projectId, changeOrderId } = await params;
  const result = await getPublicProjectChangeOrder(projectId, changeOrderId);

  if (!result.ok) {
    return (
      <div className="min-h-screen bg-[#f7f3fb] px-4 py-10">
        <div className="mx-auto max-w-2xl">
          <Card className="border-[#eadcfb] bg-white">
            <CardHeader>
              <CardTitle>Ändringen kunde inte öppnas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-7 text-[#6f6382]">{result.error.message}</p>
              <Button asChild variant="secondary">
                <Link href="/">Till startsidan</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return <PublicChangeOrderApprovalView initialData={result.data} />;
}
