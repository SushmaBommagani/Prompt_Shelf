import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { User } from "@/lib/auth";

export interface CommentItem {
  id: number;
  body: string;
  authorId: number;
  authorName: string;
  createdAt: string;
}

async function postComment(promptId: number, body: string) {
  const res = await fetch(`/api/prompts/${promptId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) throw new Error("Could not post your comment. Try again.");
}

async function deleteComment(id: number) {
  const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Could not delete the comment. Try again.");
}

/** SQLite stores UTC times without a zone; show them in the reader's local time. */
function formatTime(value: string) {
  return new Date(`${value.replace(" ", "T")}Z`).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** Comments on a prompt: the newest first, a form to add one, and delete for the author or a curator. */
export function Comments({
  promptId,
  comments,
  user,
}: {
  promptId: number;
  comments: CommentItem[];
  user: User | null;
}) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["prompt", String(promptId)] });

  const post = useMutation({
    mutationFn: () => postComment(promptId, text.trim()),
    onSuccess: () => {
      setText("");
      refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteComment(id),
    onSuccess: refresh,
  });

  const canPost = text.trim() !== "" && !post.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Comments ({comments.length})</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6">
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (canPost) post.mutate();
          }}
        >
          <Textarea
            aria-label="Your comment"
            placeholder="Share how this prompt worked for you"
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={3}
          />
          <div className="flex items-center justify-end gap-3">
            {post.isError ? (
              <p role="alert" className="mr-auto text-sm font-medium text-destructive">
                {post.error.message}
              </p>
            ) : null}
            <Button type="submit" disabled={!canPost}>
              Post comment
            </Button>
          </div>
        </form>

        {remove.isError ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {remove.error.message}
          </p>
        ) : null}

        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No comments yet. Be the first to share a tip.</p>
        ) : (
          <ul className="grid gap-4">
            {comments.map((comment) => {
              const canDelete = user !== null && (user.id === comment.authorId || user.role === "curator");
              return (
                <li key={comment.id} data-testid="comment" className="grid gap-1 border-b pb-4 last:border-b-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">
                      {comment.authorName}
                      <span className="ml-2 font-normal text-muted-foreground">
                        {formatTime(comment.createdAt)}
                      </span>
                    </p>
                    {canDelete ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete comment"
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(comment.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    ) : null}
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{comment.body}</p>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
