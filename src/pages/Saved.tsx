import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { PromptCard } from "@/components/PromptCard";
import type { PromptSummary } from "@/components/PromptCard";
import { ErrorState } from "@/components/states/ErrorState";
import { LoadingState } from "@/components/states/LoadingState";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

async function fetchSaved(): Promise<PromptSummary[]> {
  const res = await fetch("/api/saved");
  if (!res.ok) throw new Error("Could not load your saved prompts.");
  return (await res.json()) as PromptSummary[];
}

async function setRecommended(id: number, recommended: boolean) {
  const res = await fetch(`/api/prompts/${id}/recommended`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recommended }),
  });
  if (!res.ok) throw new Error("Could not update the prompt. Try again.");
}

const Saved = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: prompts, isPending, isError, refetch } = useQuery({
    queryKey: ["saved"],
    queryFn: fetchSaved,
  });

  const recommend = useMutation({
    mutationFn: ({ id, recommended }: { id: number; recommended: boolean }) =>
      setRecommended(id, recommended),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["saved"] });
      queryClient.invalidateQueries({ queryKey: ["prompts"] });
    },
  });

  const isCurator = user?.role === "curator";

  let content;
  if (isPending) {
    content = <LoadingState variant="cards" count={3} />;
  } else if (isError) {
    content = <ErrorState message="We could not load your saved prompts." onRetry={() => refetch()} />;
  } else if (prompts.length === 0) {
    content = (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-14 text-center">
        <Bookmark className="size-8 text-primary" aria-hidden="true" />
        <h2 className="text-lg font-semibold">No saved prompts yet</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Open a prompt in the library and press Save to find it here later.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Browse the library</Link>
        </Button>
      </div>
    );
  } else {
    content = (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {prompts.map((prompt) => (
          <PromptCard
            key={prompt.id}
            prompt={prompt}
            canRecommend={isCurator}
            pending={recommend.isPending}
            onToggleRecommended={(recommended) => recommend.mutate({ id: prompt.id, recommended })}
          />
        ))}
      </div>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Saved prompts"
        description="The prompts you saved, ready to use again."
      />
      {recommend.isError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          Could not update the prompt. Try again.
        </p>
      ) : null}
      {content}
    </PageContainer>
  );
};

export default Saved;
