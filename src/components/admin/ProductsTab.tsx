import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LoadError } from "@/components/QueryStatus";
import { API_URL, ApiError, api, errorMessage, type ProductInput } from "@/lib/api";
import type { Product } from "@/lib/types";
import {
  Badge,
  EmptyRow,
  Field,
  Modal,
  Pager,
  Panel,
  PrimaryButton,
  inputCls,
  money,
  tdCls,
  thCls,
} from "./ui";

type Form = {
  categoryId: string;
  sku: string;
  title: string;
  brand: string;
  description: string;
  features: string;
  price: string;
  oldPrice: string;
  stock: string;
  badge: string;
  prime: boolean;
  isActive: boolean;
  images: string[];
};

const blank: Form = {
  categoryId: "",
  sku: "",
  title: "",
  brand: "",
  description: "",
  features: "",
  price: "",
  oldPrice: "",
  stock: "0",
  badge: "",
  prime: false,
  isActive: true,
  images: [],
};

/** Uploaded images are stored as "/storage/..." paths on the API host; show them from there. */
function previewSrc(src: string): string {
  if (!src.startsWith("/")) return src;
  try {
    return `${new URL(API_URL).origin}${src}`;
  } catch {
    return src;
  }
}

/** Image URLs come back absolute; the API accepts absolute URLs and /paths alike. */
function toForm(p: Product): Form {
  return {
    categoryId: String(p.categoryId ?? ""),
    sku: p.sku ?? "",
    title: p.title,
    brand: p.brand ?? "",
    description: p.description ?? "",
    features: (p.features ?? []).join("\n"),
    price: String(p.price),
    oldPrice: p.oldPrice ? String(p.oldPrice) : "",
    stock: String(p.stock ?? 0),
    badge: p.badge ?? "",
    prime: !!p.prime,
    isActive: p.isActive ?? true,
    images: p.images ?? [],
  };
}

function toInput(f: Form): ProductInput {
  return {
    categoryId: Number(f.categoryId),
    sku: f.sku.trim() || null,
    title: f.title.trim(),
    brand: f.brand.trim() || null,
    description: f.description.trim() || null,
    features: f.features
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    price: Number(f.price),
    oldPrice: f.oldPrice.trim() ? Number(f.oldPrice) : null,
    stock: Math.max(0, Math.floor(Number(f.stock) || 0)),
    badge: f.badge.trim() || null,
    prime: f.prime,
    isActive: f.isActive,
    images: f.images,
  };
}

export function ProductsTab() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  const params = {
    q: search.trim() || undefined,
    status: status || undefined,
    lowStock: lowStock || undefined,
    page,
    perPage: 15,
  };
  const q = useQuery({
    queryKey: ["admin", "products", params],
    queryFn: () => api.admin.products(params),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.admin.deleteProduct(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin"] });
      void qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product deleted");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const products = q.data?.data ?? [];

  return (
    <Panel
      title="Products"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Title, SKU, brand"
            className={`${inputCls} w-48`}
            aria-label="Search products"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={`${inputCls} w-32`}
            aria-label="Filter by status"
          >
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <label className="flex items-center gap-1 text-xs">
            <input
              type="checkbox"
              checked={lowStock}
              onChange={(e) => {
                setLowStock(e.target.checked);
                setPage(1);
              }}
            />
            Low stock
          </label>
          <PrimaryButton onClick={() => setEditing("new")}>+ New product</PrimaryButton>
        </div>
      }
    >
      {q.isError ? (
        <LoadError error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Product</th>
                <th className={thCls}>Category</th>
                <th className={thCls}>Price</th>
                <th className={thCls}>Stock</th>
                <th className={thCls}>Status</th>
                <th className={thCls} />
              </tr>
            </thead>
            <tbody>
              {products.length === 0 && (
                <EmptyRow cols={6} text={q.isLoading ? "Loading..." : "No products found."} />
              )}
              {products.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className={tdCls}>
                    <div className="flex items-center gap-2">
                      {p.image && (
                        <img src={p.image} alt="" className="h-10 w-10 rounded object-contain" />
                      )}
                      <div>
                        <p className="line-clamp-1 max-w-xs font-medium">{p.title}</p>
                        <p className="text-xs text-muted-foreground">{p.sku ?? "no SKU"}</p>
                      </div>
                    </div>
                  </td>
                  <td className={tdCls}>{p.categoryName ?? p.category}</td>
                  <td className={tdCls}>{money(p.price)}</td>
                  <td
                    className={`${tdCls} font-semibold ${(p.stock ?? 0) <= 5 ? "text-destructive" : ""}`}
                  >
                    {p.stock}
                  </td>
                  <td className={tdCls}>
                    <Badge value={p.isActive ? "active" : "inactive"} />
                  </td>
                  <td className={`${tdCls} whitespace-nowrap text-right`}>
                    <button
                      onClick={() => setEditing(p)}
                      className="mr-3 text-xs text-link hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            `Delete "${p.title}"? Past orders keep their own copy of the details.`,
                          )
                        )
                          remove.mutate(p.id);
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
      <Pager page={page} last={q.data?.meta.last_page ?? 1} onChange={setPage} />

      {editing && (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void qc.invalidateQueries({ queryKey: ["admin"] });
            void qc.invalidateQueries({ queryKey: ["products"] });
            void qc.invalidateQueries({ queryKey: ["product"] });
          }}
        />
      )}
    </Panel>
  );
}

function ProductForm({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [f, setF] = useState<Form>(product ? toForm(product) : blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const categories = useQuery({ queryKey: ["admin", "categories"], queryFn: api.admin.categories });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files)) added.push((await api.admin.upload(file)).path);
      setF((p) => ({ ...p, images: [...p.images, ...added] }));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const body = toInput(f);
      if (product) await api.admin.updateProduct(product.id, body);
      else await api.admin.createProduct(body);
      toast.success(product ? "Product updated" : "Product created");
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) next[k.split(".")[0]] = v[0];
        setErrors(next);
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title={product ? "Edit product" : "New product"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Title" error={errors.title}>
            <input
              className={inputCls}
              value={f.title}
              onChange={(e) => set("title", e.target.value)}
              required
            />
          </Field>
        </div>
        <Field label="Category" error={errors.categoryId}>
          <select
            className={inputCls}
            value={f.categoryId}
            onChange={(e) => set("categoryId", e.target.value)}
            required
          >
            <option value="">Select...</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Brand" error={errors.brand}>
          <input
            className={inputCls}
            value={f.brand}
            onChange={(e) => set("brand", e.target.value)}
          />
        </Field>
        <Field label="Price ($)" error={errors.price}>
          <input
            className={inputCls}
            type="number"
            min="0"
            step="0.01"
            value={f.price}
            onChange={(e) => set("price", e.target.value)}
            required
          />
        </Field>
        <Field label="Old price ($, must be higher than price)" error={errors.oldPrice}>
          <input
            className={inputCls}
            type="number"
            min="0"
            step="0.01"
            value={f.oldPrice}
            onChange={(e) => set("oldPrice", e.target.value)}
          />
        </Field>
        <Field label="Stock" error={errors.stock}>
          <input
            className={inputCls}
            type="number"
            min="0"
            step="1"
            value={f.stock}
            onChange={(e) => set("stock", e.target.value)}
            required
          />
        </Field>
        <Field label="SKU" error={errors.sku}>
          <input className={inputCls} value={f.sku} onChange={(e) => set("sku", e.target.value)} />
        </Field>
        <Field label="Badge (e.g. Best Seller)" error={errors.badge}>
          <input
            className={inputCls}
            value={f.badge}
            onChange={(e) => set("badge", e.target.value)}
          />
        </Field>
        <div className="flex items-end gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={f.prime}
              onChange={(e) => set("prime", e.target.checked)}
            />{" "}
            Prime delivery
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={f.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
            />{" "}
            Visible in store
          </label>
        </div>
        <div className="sm:col-span-2">
          <Field label="Description" error={errors.description}>
            <textarea
              className={inputCls}
              rows={3}
              value={f.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Features (one per line)" error={errors.features}>
            <textarea
              className={inputCls}
              rows={3}
              value={f.features}
              onChange={(e) => set("features", e.target.value)}
            />
          </Field>
        </div>

        <div className="sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold">
            Images (first one is the main picture)
          </span>
          {errors.images && <p className="mb-1 text-xs text-destructive">{errors.images}</p>}
          <ul className="mb-2 flex flex-wrap gap-2">
            {f.images.map((src, i) => (
              <li key={`${src}-${i}`} className="relative">
                <img
                  src={previewSrc(src)}
                  alt=""
                  className="h-16 w-16 rounded border border-border object-contain"
                />
                <button
                  type="button"
                  aria-label="Remove image"
                  onClick={() =>
                    set(
                      "images",
                      f.images.filter((_, j) => j !== i),
                    )
                  }
                  className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-destructive text-xs text-white"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              disabled={uploading}
              onChange={(e) => {
                void upload(e.target.files);
                e.target.value = "";
              }}
              className="text-xs"
              aria-label="Upload images"
            />
            <UrlAdder onAdd={(u) => set("images", [...f.images, u])} />
          </div>
          {uploading && <p className="mt-1 text-xs text-muted-foreground">Uploading...</p>}
        </div>

        <div className="flex justify-end gap-2 sm:col-span-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-1.5 text-sm hover:bg-muted"
          >
            Cancel
          </button>
          <PrimaryButton type="submit" busy={busy || uploading}>
            Save product
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

function UrlAdder({ onAdd }: { onAdd: (url: string) => void }) {
  const [url, setUrl] = useState("");
  const add = () => {
    const u = url.trim();
    if (/^https?:\/\//i.test(u)) {
      onAdd(u);
      setUrl("");
    } else {
      toast.error("Enter a full image URL starting with http:// or https://");
    }
  };
  return (
    <div className="flex gap-1">
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        placeholder="...or paste image URL"
        className={`${inputCls} w-56 py-1 text-xs`}
        aria-label="Image URL"
      />
      <button
        type="button"
        onClick={add}
        className="rounded border border-border px-2 text-xs hover:bg-muted"
      >
        Add
      </button>
    </div>
  );
}
