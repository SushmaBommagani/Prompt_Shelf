import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "@/lib/icons";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { PromptCard } from "@/components/PromptCard";
import type { PromptSummary } from "@/components/PromptCard";
import { ErrorState } from "@/components/states/ErrorState";
import { LoadingState } from "@/components/states/LoadingState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth";

const ALL_TAGS = "all";

async function fetchPrompts(): Promise<PromptSummary[]> {
  const res = await fetch("/api/prompts");
  if (!res.ok) throw new Error("Could not load the prompts.");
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

const NoMatchArt = () => (
  <svg viewBox="0 0 200 160" className="h-32 w-40 text-primary" aria-hidden="true">
    <rect x="50" y="26" width="100" height="92" rx="10" fill="#eceff8" stroke="currentColor" strokeWidth="3" />
    <rect x="70" y="54" width="60" height="6" rx="3" fill="currentColor" opacity="0.6" />
    <rect x="70" y="70" width="44" height="6" rx="3" fill="currentColor" opacity="0.35" />
    <circle cx="132" cy="104" r="16" fill="#ffffff" stroke="currentColor" strokeWidth="5" />
    <line x1="144" y1="116" x2="156" y2="128" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
  </svg>
);

const Index = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState(ALL_TAGS);

  const { data: prompts, isPending, isError, refetch } = useQuery({
    queryKey: ["prompts"],
    queryFn: fetchPrompts,
  });

  const recommend = useMutation({
    mutationFn: ({ id, recommended }: { id: number; recommended: boolean }) =>
      setRecommended(id, recommended),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["prompts"] }),
  });

  const tags = useMemo(
    () => [...new Set((prompts ?? []).flatMap((prompt) => prompt.tags))].sort(),
    [prompts],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (prompts ?? []).filter(
      (prompt) =>
        prompt.title.toLowerCase().includes(needle) &&
        (tag === ALL_TAGS || prompt.tags.includes(tag)),
    );
  }, [prompts, search, tag]);

  const isCurator = user?.role === "curator";

  let content;
  if (isPending) {
    content = <LoadingState variant="cards" count={6} />;
  } else if (isError) {
    content = (
      <ErrorState message="We could not load the prompt library." onRetry={() => refetch()} />
    );
  } else if (prompts.length === 0) {
    content = (
      <div className="rounded-lg border border-dashed px-6 py-14 text-center">
        <h2 className="text-lg font-semibold">No prompts yet</h2>
        <p className="mt-1 text-sm text-muted-foreground">Prompts your team saves will appear here.</p>
      </div>
    );
  } else if (visible.length === 0) {
    content = (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-12 text-center">
        <NoMatchArt />
        <h2 className="mt-4 text-lg font-semibold">No prompts match your search</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Try a different word in the title, or choose another tag.
        </p>
      </div>
    );
  } else {
    content = (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((prompt) => (
          <PromptCard
            key={prompt.id}
            prompt={prompt}
            canRecommend={isCurator}
            pending={recommend.isPending}
            onToggleRecommended={(recommended) =>
              recommend.mutate({ id: prompt.id, recommended })
            }
          />
        ))}
      </div>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Prompt library"
        description="Find a prompt that works, fill in its blanks and copy it."
        actions={
          <Button asChild>
            <Link to="/prompts/new">
              <Plus className="size-4" />
              New prompt
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search by title"
            placeholder="Search by title"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={tag} onValueChange={setTag}>
          <SelectTrigger aria-label="Filter by tag" className="sm:w-56">
            <SelectValue placeholder="All tags" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_TAGS}>All tags</SelectItem>
            {tags.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {recommend.isError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          Could not update the prompt. Try again.
        </p>
      ) : null}

      {content}
    </PageContainer>
  );
};

export default Index;
