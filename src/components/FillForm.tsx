import { useMemo, useState } from "react";
import { Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";

const FIELD_PATTERN = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

/** The distinct fill-in field names in a prompt, in the order they first appear. */
export function fieldNames(body: string): string[] {
  return [...new Set([...body.matchAll(FIELD_PATTERN)].map((match) => match[1]))];
}

/** The prompt with every filled-in field replaced by its value; empty fields stay as written. */
export function fillText(body: string, values: Record<string, string>): string {
  return body.replace(FIELD_PATTERN, (whole, name: string) => {
    const value = values[name] ?? "";
    return value.trim() === "" ? whole : value;
  });
}

/**
 * One box per fill-in field, the finished text below it, and a Copy button
 * that stays off until every field has a value.
 */
export function FillForm({ body }: { body: string }) {
  const fields = useMemo(() => fieldNames(body), [body]);
  const [values, setValues] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const complete = fields.every((name) => (values[name] ?? "").trim() !== "");
  const finished = fillText(body, values);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(finished);
      toast({ title: "Copied to clipboard" });
    } catch {
      toast({
        title: "Could not copy",
        description: "Select the text and copy it by hand.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Fill in the blanks</CardTitle>
        </CardHeader>
        <CardContent>
          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">This prompt has no blanks to fill in.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((name) => (
                <div key={name} className="grid gap-2">
                  <Label htmlFor={`field-${name}`}>{name}</Label>
                  <Input
                    id={`field-${name}`}
                    name={name}
                    value={values[name] ?? ""}
                    onChange={(event) =>
                      setValues((current) => ({ ...current, [name]: event.target.value }))
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Finished prompt</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p data-testid="finished-prompt" className="whitespace-pre-wrap text-sm leading-relaxed">
            {finished}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={copy} disabled={!complete}>
              <Copy className="size-4" />
              Copy
            </Button>
            {complete ? null : (
              <p className="text-sm text-muted-foreground">Fill in every blank to copy the prompt.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
