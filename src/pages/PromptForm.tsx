import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { fieldNames } from "@/components/FillForm";
import { ErrorState } from "@/components/states/ErrorState";
import { LoadingState } from "@/components/states/LoadingState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/auth";
import type { PromptDetailData } from "@/pages/PromptDetail";

function parseTags(text: string): string[] {
  return [...new Set(text.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
}

async function fetchPrompt(id: string): Promise<PromptDetailData | null> {
  const res = await fetch(`/api/prompts/${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Could not load this prompt.");
  return (await res.json()) as PromptDetailData;
}

async function savePrompt(promptId: number | undefined, payload: object): Promise<{ id: number }> {
  const res = await fetch(promptId === undefined ? "/api/prompts" : `/api/prompts/${promptId}`, {
    method: promptId === undefined ? "POST" : "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Could not save the prompt. Try again.");
  return (await res.json()) as { id: number };
}

function PromptEditor({ prompt }: { prompt?: PromptDetailData }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(prompt?.title ?? "");
  const [model, setModel] = useState(prompt?.model ?? "");
  const [tagText, setTagText] = useState(prompt?.tags.join(", ") ?? "");
  const [isPrivate, setIsPrivate] = useState(prompt?.isPrivate ?? false);
  const [body, setBody] = useState(prompt?.body ?? "");
  const [attempted, setAttempted] = useState(false);

  const tags = parseTags(tagText);
  const fields = fieldNames(body);
  const problems = {
    title: title.trim() === "",
    body: body.trim() === "",
    tags: tags.length === 0,
  };

  const save = useMutation({
    mutationFn: () =>
      savePrompt(prompt?.id, {
        title: title.trim(),
        model: model.trim(),
        body: body.trim(),
        tags,
        isPrivate,
      }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["prompts"] });
      queryClient.invalidateQueries({ queryKey: ["prompt", String(saved.id)] });
      navigate(`/prompts/${saved.id}`);
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (problems.title || problems.body || problems.tags) return;
    save.mutate();
  };

  const showTitleError = attempted && problems.title;
  const showBodyError = attempted && problems.body;
  const showTagsError = attempted && problems.tags;

  return (
    <form onSubmit={submit} noValidate className="grid gap-6">
      <Card>
        <CardContent className="grid gap-5 pt-6">
          <div className="grid gap-2">
            <Label htmlFor="prompt-title">Title</Label>
            <Input
              id="prompt-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-invalid={showTitleError}
              aria-describedby={showTitleError ? "prompt-title-error" : undefined}
            />
            {showTitleError ? (
              <p id="prompt-title-error" className="text-sm font-medium text-destructive">
                Enter a title.
              </p>
            ) : null}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="prompt-model">Model</Label>
              <Input
                id="prompt-model"
                placeholder="For example GPT-4o"
                value={model}
                onChange={(event) => setModel(event.target.value)}
              />
              <p className="text-sm text-muted-foreground">Leave blank if it works with any model.</p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="prompt-tags">Tags</Label>
              <Input
                id="prompt-tags"
                placeholder="sales, email"
                value={tagText}
                onChange={(event) => setTagText(event.target.value)}
                aria-invalid={showTagsError}
                aria-describedby={showTagsError ? "prompt-tags-error" : undefined}
              />
              {showTagsError ? (
                <p id="prompt-tags-error" className="text-sm font-medium text-destructive">
                  Add at least one tag.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Separate tags with commas.</p>
              )}
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-md border p-4">
            <div className="grid gap-1">
              <Label htmlFor="prompt-private">Private</Label>
              <p className="text-sm text-muted-foreground">
                Only you can see a private prompt. It is left out of the library and search.
              </p>
            </div>
            <Switch id="prompt-private" checked={isPrivate} onCheckedChange={setIsPrivate} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="prompt-body">Prompt text</Label>
            <Textarea
              id="prompt-body"
              rows={10}
              placeholder="Write your prompt. Put blanks in curly brackets, like {customer_name}."
              value={body}
              onChange={(event) => setBody(event.target.value)}
              aria-invalid={showBodyError}
              aria-describedby={showBodyError ? "prompt-body-error" : undefined}
            />
            {showBodyError ? (
              <p id="prompt-body-error" className="text-sm font-medium text-destructive">
                Enter the prompt text.
              </p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <p className="text-sm font-medium">Fill-in boxes</p>
            {fields.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                None yet. Write a name in curly brackets, such as {"{customer_name}"}, to add a box.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {fields.map((name) => (
                  <Badge key={name} variant="secondary">
                    {name}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {save.isError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {save.error.message}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link to={prompt ? `/prompts/${prompt.id}` : "/"}>Cancel</Link>
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {prompt ? "Save changes" : "Save prompt"}
        </Button>
      </div>
    </form>
  );
}

const PromptForm = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const isEdit = id !== undefined;

  const { data: prompt, isPending, isError, refetch } = useQuery({
    queryKey: ["prompt", id],
    queryFn: () => fetchPrompt(id ?? ""),
    enabled: isEdit,
  });

  let content;
  if (!isEdit) {
    content = <PromptEditor />;
  } else if (isPending) {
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
  } else if (user?.id !== prompt.authorId && user?.role !== "curator") {
    content = (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-14 text-center">
        <h2 className="text-lg font-semibold">You cannot edit this prompt</h2>
        <p className="text-sm text-muted-foreground">Only the author or a curator can change it.</p>
        <Button asChild variant="outline">
          <Link to={`/prompts/${prompt.id}`}>Back to prompt</Link>
        </Button>
      </div>
    );
  } else {
    content = <PromptEditor key={prompt.id} prompt={prompt} />;
  }

  return (
    <PageContainer>
      <PageHeader
        title={isEdit ? "Edit prompt" : "New prompt"}
        description="Give the prompt a clear title and put each blank in curly brackets."
      />
      {content}
    </PageContainer>
  );
};

export default PromptForm;
