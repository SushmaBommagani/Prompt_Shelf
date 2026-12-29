import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bookmark, History, Lock, Pencil, Star, Trash2 } from "lucide-react";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Comments } from "@/components/Comments";
import type { CommentItem } from "@/components/Comments";
import { FillForm } from "@/components/FillForm";
import { ErrorState } from "@/components/states/ErrorState";
import { LoadingState } from "@/components/states/LoadingState";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";

export interface PromptDetailData {
  id: number;
  title: string;
  model: string;
  body: string;
  authorId: number;
  authorName: string;
  isPrivate: boolean;
  isRecommended: boolean;
  avgRating: number | null;
  ratingCount: number;
  myRating: number | null;
  isSaved: boolean;
  tags: string[];
  comments: CommentItem[];
}

interface RatingSummary {
  avgRating: number | null;
  ratingCount: number;
  myRating: number;
}

const STARS = [1, 2, 3, 4, 5];

/** Null when the prompt does not exist or is private to someone else. */
async function fetchPrompt(id: string): Promise<PromptDetailData | null> {
  const res = await fetch(`/api/prompts/${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Could not load this prompt.");
  return (await res.json()) as PromptDetailData;
}

async function ratePrompt(id: string, stars: number): Promise<RatingSummary> {
  const res = await fetch(`/api/prompts/${id}/rating`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stars }),
  });
  if (!res.ok) throw new Error("Could not save your rating. Try again.");
  return (await res.json()) as RatingSummary;
}

async function setSaved(id: string, saved: boolean) {
  const res = await fetch(`/api/prompts/${id}/saved`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ saved }),
  });
  if (!res.ok) throw new Error("Could not update your saved list. Try again.");
}

async function deletePrompt(id: string) {
  const res = await fetch(`/api/prompts/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Could not delete the prompt. Try again.");
}

const PromptDetail = () => {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [hovered, setHovered] = useState<number | null>(null);

  const { data: prompt, isPending, isError, refetch } = useQuery({
    queryKey: ["prompt", id],
    queryFn: () => fetchPrompt(id),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["prompt", id] });
    queryClient.invalidateQueries({ queryKey: ["prompts"] });
  };

  const rate = useMutation({
    mutationFn: (stars: number) => ratePrompt(id, stars),
    onSuccess: refresh,
  });

  const save = useMutation({
    mutationFn: (saved: boolean) => setSaved(id, saved),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: () => deletePrompt(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prompts"] });
      navigate("/", { replace: true });
    },
  });

  let content;
  if (isPending) {
    content = <LoadingState variant="cards" count={1} />;
  } else if (isError) {
    content = <ErrorState message="We could not load this prompt." onRetry={() => refetch()} />;
  } else if (prompt === null) {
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
    const shownRating = hovered ?? prompt.myRating ?? 0;
    const canEdit = user !== null && (user.id === prompt.authorId || user.role === "curator");
    content = (
      <>
        <div className="flex flex-wrap items-center gap-2">
          {prompt.isRecommended ? <Badge>Recommended</Badge> : null}
          {prompt.isPrivate ? (
            <Badge variant="outline" className="gap-1">
              <Lock className="size-3" />
              Private
            </Badge>
          ) : null}
          <Badge variant="secondary">{prompt.model}</Badge>
          {prompt.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={`/prompts/${prompt.id}/versions`}>
              <History className="size-4" />
              Versions
            </Link>
          </Button>
          {canEdit ? (
            <>
              <Button asChild variant="outline" size="sm">
                <Link to={`/prompts/${prompt.id}/edit`}>
                  <Pencil className="size-4" />
                  Edit
                </Link>
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <Trash2 className="size-4" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this prompt?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The prompt with its versions, ratings and comments will be removed. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction disabled={remove.isPending} onClick={() => remove.mutate()}>
                      Delete prompt
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          ) : null}
        </div>
        {remove.isError ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {remove.error.message}
          </p>
        ) : null}

        <Card>
          <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid gap-2">
              <div className="flex items-center" onMouseLeave={() => setHovered(null)}>
                {STARS.map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    aria-label={`Rate ${stars} ${stars === 1 ? "star" : "stars"}`}
                    disabled={rate.isPending}
                    onMouseEnter={() => setHovered(stars)}
                    onClick={() => rate.mutate(stars)}
                    className="rounded-sm p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  >
                    <Star
                      className={
                        stars <= shownRating ? "size-7 fill-primary text-primary" : "size-7 text-muted-foreground"
                      }
                    />
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {prompt.avgRating === null
                  ? "No ratings yet"
                  : `${prompt.avgRating.toFixed(1)} average from ${prompt.ratingCount} ${prompt.ratingCount === 1 ? "rating" : "ratings"}`}
                {" · "}
                {prompt.myRating === null ? "You have not rated this yet" : `Your rating: ${prompt.myRating} of 5`}
              </p>
              {rate.isError ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {rate.error.message}
                </p>
              ) : null}
            </div>

            <Button
              variant={prompt.isSaved ? "secondary" : "outline"}
              aria-pressed={prompt.isSaved}
              disabled={save.isPending}
              onClick={() => save.mutate(!prompt.isSaved)}
            >
              <Bookmark className={prompt.isSaved ? "size-4 fill-current" : "size-4"} />
              {prompt.isSaved ? "Saved" : "Save"}
            </Button>
          </CardContent>
        </Card>
        {save.isError ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {save.error.message}
          </p>
        ) : null}

        <FillForm key={prompt.id} body={prompt.body} />

        <Comments promptId={prompt.id} comments={prompt.comments} user={user} />
      </>
    );
  }

  return (
    <PageContainer>
      <Link
        to="/"
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to library
      </Link>
      {prompt ? (
        <PageHeader title={prompt.title} description={`Written by ${prompt.authorName} for ${prompt.model}`} />
      ) : null}
      {content}
    </PageContainer>
  );
};

export default PromptDetail;
