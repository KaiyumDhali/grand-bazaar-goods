import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LoadError } from "@/components/QueryStatus";
import { ApiError, api, errorMessage } from "@/lib/api";
import type { Category } from "@/lib/types";
import { Badge, EmptyRow, Field, Modal, Panel, PrimaryButton, inputCls, tdCls, thCls } from "./ui";

export function CategoriesTab() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "categories"], queryFn: api.admin.categories });
  const [editing, setEditing] = useState<Category | "new" | null>(null);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin"] });
    void qc.invalidateQueries({ queryKey: ["categories"] });
  };

  const remove = useMutation({
    mutationFn: (id: number) => api.admin.deleteCategory(id),
    onSuccess: () => {
      refresh();
      toast.success("Category deleted");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Panel
      title="Categories"
      actions={<PrimaryButton onClick={() => setEditing("new")}>+ New category</PrimaryButton>}
    >
      {q.isError ? (
        <LoadError error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Name</th>
                <th className={thCls}>Slug</th>
                <th className={thCls}>Products</th>
                <th className={thCls}>Order</th>
                <th className={thCls}>Status</th>
                <th className={thCls} />
              </tr>
            </thead>
            <tbody>
              {(q.data ?? []).length === 0 && (
                <EmptyRow cols={6} text={q.isLoading ? "Loading..." : "No categories yet."} />
              )}
              {(q.data ?? []).map((c) => (
                <tr key={c.id} className="border-t border-border">
                  <td className={`${tdCls} font-medium`}>{c.name}</td>
                  <td className={tdCls}>{c.slug}</td>
                  <td className={tdCls}>{c.productsCount ?? 0}</td>
                  <td className={tdCls}>{c.sortOrder}</td>
                  <td className={tdCls}>
                    <Badge value={c.isActive ? "active" : "inactive"} />
                  </td>
                  <td className={`${tdCls} whitespace-nowrap text-right`}>
                    <button
                      onClick={() => setEditing(c)}
                      className="mr-3 text-xs text-link hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete category "${c.name}"?`)) remove.mutate(c.id);
                      }}
                      className="text-xs text-destructive hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <CategoryForm
          key={editing === "new" ? "new" : editing.id}
          category={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refresh();
          }}
        />
      )}
    </Panel>
  );
}

function CategoryForm({
  category,
  onClose,
  onSaved,
}: {
  category: Category | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [image, setImage] = useState(category?.image ?? "");
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 0));
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = {
      name: name.trim(),
      slug: slug.trim() || null,
      image: image.trim() || null,
      sortOrder: Math.max(0, Math.floor(Number(sortOrder) || 0)),
      isActive,
    };
    try {
      if (category) await api.admin.updateCategory(category.id, body);
      else await api.admin.createCategory(body);
      toast.success("Category saved");
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) next[k] = v[0];
        setErrors(next);
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title={category ? "Edit category" : "New category"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" error={errors.name}>
          <input
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Field>
        <Field label="Slug (lowercase-with-dashes, blank = auto)" error={errors.slug}>
          <input className={inputCls} value={slug} onChange={(e) => setSlug(e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Image URL or /path" error={errors.image}>
            <input
              className={inputCls}
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://... or /storage/..."
            />
          </Field>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploading}
            className="mt-2 text-xs"
            aria-label="Upload category image"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setUploading(true);
              try {
                setImage((await api.admin.upload(file)).path);
              } catch (err) {
                toast.error(errorMessage(err));
              } finally {
                setUploading(false);
              }
            }}
          />
        </div>
        <Field label="Sort order" error={errors.sortOrder}>
          <input
            className={inputCls}
            type="number"
            min="0"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          />
        </Field>
        <label className="flex items-end gap-2 text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />{" "}
          Visible in store
        </label>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-1.5 text-sm hover:bg-muted"
          >
            Cancel
          </button>
          <PrimaryButton type="submit" busy={busy || uploading}>
            Save category
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}
