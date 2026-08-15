import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Newspaper, Pencil, Plus, Search, Trash2, Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EmptyState, PageHeading, Pill, TableSkeleton } from "@/components/admin/ui";
import { newsApi, type ApiNews } from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/news")({
  head: () => ({
    meta: [
      { title: "News & promotions — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewsPage,
});

const CATEGORIES = ["promotion", "new_vehicle", "discount", "announcement", "general"] as const;
type Category = (typeof CATEGORIES)[number];

const CATEGORY_LABEL: Record<Category, string> = {
  promotion: "Promotion",
  new_vehicle: "New Vehicle",
  discount: "Discount",
  announcement: "Announcement",
  general: "General",
};

const CATEGORY_TONE: Record<Category, "green" | "blue" | "gold" | "slate" | "amber"> = {
  promotion: "green",
  new_vehicle: "blue",
  discount: "gold",
  announcement: "amber",
  general: "slate",
};

type EmptyForm = { title: string; content: string; excerpt: string; category: Category; status: string };
const EMPTY_FORM: EmptyForm = { title: "", content: "", excerpt: "", category: "general", status: "draft" };

function NewsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<ApiNews | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<ApiNews | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["news", "admin-list"],
    queryFn: () => newsApi.list({ limit: 100 }),
    staleTime: 30_000,
  });

  const articles = data?.data ?? [];

  const filtered = q.trim()
    ? articles.filter(
        (a) =>
          a.title.toLowerCase().includes(q.toLowerCase()) ||
          a.category.toLowerCase().includes(q.toLowerCase()),
      )
    : articles;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => newsApi.delete(id),
    onSuccess: () => {
      toast.success("Article deleted.");
      qc.invalidateQueries({ queryKey: ["news"] });
      setDeleting(null);
    },
    onError: () => toast.error("Failed to delete article."),
  });

  const toggleStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      newsApi.updateStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["news"] });
      toast.success("Status updated.");
    },
    onError: () => toast.error("Failed to update status."),
  });

  return (
    <div className="space-y-5">
      <PageHeading
        title="News & promotions"
        description={`${articles.length} articles`}
        action={
          <Button className="rounded-xl" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> New article
          </Button>
        }
      />

      <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/70 p-4">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search articles"
              className="h-10 rounded-xl pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Newspaper}
            title="No articles yet"
            description="Publish promotions, discounts and announcements."
            action={
              <Button className="rounded-xl" onClick={() => setCreating(true)}>
                <Plus className="size-4" /> New article
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <p className="font-semibold">{a.title}</p>
                      {a.excerpt && (
                        <p className="line-clamp-1 text-xs text-muted-foreground">{a.excerpt}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Pill tone={CATEGORY_TONE[a.category as Category] ?? "slate"}>
                        {CATEGORY_LABEL[a.category as Category] ?? a.category}
                      </Pill>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {a.publishedAt
                        ? new Date(a.publishedAt).toLocaleDateString()
                        : new Date(a.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() =>
                          toggleStatus.mutate({
                            id: a.id,
                            status: a.status === "published" ? "draft" : "published",
                          })
                        }
                        className="cursor-pointer"
                        title="Click to toggle status"
                      >
                        <Pill tone={a.status === "published" ? "green" : "amber"}>
                          {a.status}
                        </Pill>
                      </button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost" size="icon" aria-label="Edit"
                          onClick={() => setEditing(a)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" aria-label="Delete"
                          onClick={() => setDeleting(a)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Create / Edit dialog */}
      <ArticleFormDialog
        article={editing}
        open={creating || editing !== null}
        onOpenChange={(o) => {
          if (!o) { setEditing(null); setCreating(false); }
        }}
        onSaved={() => qc.invalidateQueries({ queryKey: ["news"] })}
      />

      {/* Delete confirm */}
      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleting?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleting && deleteMutation.mutate(deleting.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── Article form dialog ──────────────────────────────────────────────────────

function ArticleFormDialog({
  article, open, onOpenChange, onSaved,
}: {
  article: ApiNews | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EmptyForm>(
    article
      ? {
          title: article.title,
          content: article.content,
          excerpt: article.excerpt ?? "",
          category: (article.category as Category) ?? "general",
          status: article.status,
        }
      : EMPTY_FORM,
  );

  // Reset when dialog opens for a different article
  const prevId = article?.id;
  useState(() => {
    setForm(
      article
        ? { title: article.title, content: article.content, excerpt: article.excerpt ?? "", category: (article.category as Category) ?? "general", status: article.status }
        : EMPTY_FORM,
    );
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast.error("Title and content are required.");
      return;
    }
    setSaving(true);
    try {
      if (article) {
        await newsApi.update(article.id, form);
        // If status changed, update it separately
        if (form.status !== article.status) {
          await newsApi.updateStatus(article.id, form.status);
        }
      } else {
        const created = await newsApi.create({ ...form });
        if (form.status === "published") {
          await newsApi.updateStatus(created.id, "published");
        }
      }
      toast.success(article ? "Article updated." : "Article created.");
      onSaved();
      onOpenChange(false);
    } catch {
      toast.error("Failed to save article.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{article ? "Edit article" : "New article"}</DialogTitle>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label>Title *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Free delivery in Kigali all August"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as Category })}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{CATEGORY_LABEL[c]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Excerpt <span className="text-muted-foreground">(short description)</span></Label>
            <Input
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              placeholder="Brief summary shown in listings"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Content *</Label>
            <Textarea
              rows={8}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Full article content..."
              required
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {article ? "Save changes" : "Create article"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
