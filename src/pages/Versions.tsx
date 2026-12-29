import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RotateCcw } from "lucide-react";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/states/ErrorState";
import { LoadingState } from "@/components/states/LoadingState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface VersionItem {
  id: number;
  title: string;
  body: string;
  editorName: string;
  createdAt: string;
  isCurrent: boolean;
}

interface VersionsData {
  promptId: number;
  title: string;
  canRestore: boolean;
  versions: VersionItem[];
}

async function fetchVersions(id: string): Promise<VersionsData | null> {
  const res = await fetch(`/api/prompts/${id}/versions`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Could not load the versions.");
  return (await res.json()) as VersionsData;
}

async function restoreVersion(id: string, versionId: number) {
  const res = await fetch(`/api/prompts/${id}/versions/${versionId}/restore`, { method: "POST" });
  if (!res.ok) throw new Error("Could not restore this version. Try again.");
}

/** SQLite stores UTC times without a zone; show them in the reader's local time. */
function formatTime(value: string) {
  return new Date(`${value.replace(" ", "T")}Z`).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const Versions = () => {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["versions", id],
    queryFn: () => fetchVersions(id),
  });

  const restore = useMutation({
    mutationFn: (versionId: number) => restoreVersion(id, versionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["versions", id] });
      queryClient.invalidateQueries({ queryKey: ["prompt", id] });
      queryClient.invalidateQueries({ queryKey: ["prompts"] });
    },
  });

  let content;
  if (isPending) {
    content = <LoadingState variant="list" count={3} />;
  } else if (isError) {
    content = <ErrorState message="We could not load the versions." onRetry={() => refetch()} />;
  } else if (data === null) {
    content = (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-14 text-center">
        <h2 className="text-lg font-semibold">This prompt is not in the library</h2>
        <p className="text-sm text-muted-foreground">It may have been removed or made private.</p>
        <Button asChild variant="outline">
          <Link to="/">Back to library</Link>
        </Button>
      </div>
    );
  } else {
    content = (
      <div className="grid gap-4">
        {restore.isError ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {restore.error.message}
          </p>
        ) : null}
        <ol className="grid gap-4">
          {data.versions.map((version) => (
            <li key={version.id} data-testid="version">
              <Card>
                <CardContent className="grid gap-3 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{version.title}</h2>
                      {version.isCurrent ? <Badge>Current</Badge> : null}
                    </div>
                    {data.canRestore && !version.isCurrent ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={restore.isPending}
                        onClick={() => restore.mutate(version.id)}
                      >
                        <RotateCcw className="size-4" />
                        Restore
                      </Button>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Saved by {version.editorName} · {formatTime(version.createdAt)}
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{version.body}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <PageContainer>
      <Link
        to={`/prompts/${id}`}
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to prompt
      </Link>
      <PageHeader
        title={data ? data.title : "Versions"}
        description="Every saved version of this prompt, newest first."
      />
      {content}
    </PageContainer>
  );
};

export default Versions;
