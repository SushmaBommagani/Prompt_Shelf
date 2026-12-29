import { useId } from "react";
import { Link } from "react-router-dom";
import { Lock, Star } from "@/lib/icons";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export interface PromptSummary {
  id: number;
  title: string;
  model: string;
  authorName: string;
  isPrivate: boolean;
  isRecommended: boolean;
  avgRating: number | null;
  ratingCount: number;
  tags: string[];
}

/**
 * One prompt in the library. Curators see a Recommended switch on the card;
 * members do not.
 */
export function PromptCard({
  prompt,
  canRecommend,
  pending,
  onToggleRecommended,
}: {
  prompt: PromptSummary;
  canRecommend: boolean;
  pending: boolean;
  onToggleRecommended: (recommended: boolean) => void;
}) {
  const switchId = useId();

  return (
    <Card data-testid="prompt-card" className="flex flex-col">
      <CardHeader className="space-y-3 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {prompt.isRecommended ? <Badge>Recommended</Badge> : null}
          {prompt.isPrivate ? (
            <Badge variant="outline" className="gap-1">
              <Lock className="size-3" />
              Private
            </Badge>
          ) : null}
        </div>
        <Link
          to={`/prompts/${prompt.id}`}
          className="text-lg font-semibold leading-snug text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          {prompt.title}
        </Link>
        <p className="text-sm text-muted-foreground">by {prompt.authorName}</p>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{prompt.model}</Badge>
          {prompt.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t pt-4 text-sm">
          <span className="flex items-center gap-1.5 text-foreground">
            <Star className="size-4 fill-primary text-primary" />
            {prompt.avgRating === null
              ? "No ratings yet"
              : `${prompt.avgRating.toFixed(1)} · ${prompt.ratingCount} ${prompt.ratingCount === 1 ? "rating" : "ratings"}`}
          </span>
          {canRecommend ? (
            <div className="flex items-center gap-2">
              <Switch
                id={switchId}
                checked={prompt.isRecommended}
                disabled={pending}
                onCheckedChange={onToggleRecommended}
              />
              <Label htmlFor={switchId} className="text-sm font-normal">
                Mark recommended
              </Label>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
