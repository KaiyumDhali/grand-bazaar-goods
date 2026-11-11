import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LoadError } from "@/components/QueryStatus";
import { api, errorMessage } from "@/lib/api";
import type { ContactMessage } from "@/lib/types";
import { Badge, EmptyRow, Pager, Panel, inputCls, tdCls, thCls } from "./ui";

export function MessagesTab() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const params = { status: status || undefined, page };
  const q = useQuery({
    queryKey: ["admin", "messages", params],
    queryFn: () => api.admin.messages(params),
    placeholderData: keepPreviousData,
  });

  const refresh = () => void qc.invalidateQueries({ queryKey: ["admin"] });
  const setMsgStatus = useMutation({
    mutationFn: (v: { id: number; status: ContactMessage["status"] }) =>
      api.admin.updateMessage(v.id, v.status),
    onSuccess: refresh,
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.admin.deleteMessage(id),
    onSuccess: () => {
      refresh();
      toast.success("Message deleted");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const messages = q.data?.data ?? [];

  return (
    <Panel
      title="Contact messages"
      actions={
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={`${inputCls} w-36`}
          aria-label="Filter by status"
        >
          <option value="">All</option>
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="resolved">Resolved</option>
        </select>
      }
    >
      {q.isError ? (
        <LoadError error={q.error} onRetry={() => q.refetch()} />
      ) : messages.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {q.isLoading ? "Loading..." : "No messages."}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {messages.map((m) => (
            <li key={m.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  <span className="font-semibold">{m.name}</span>{" "}
                  <a href={`mailto:${m.email}`} className="text-link hover:underline">
                    {m.email}
                  </a>{" "}
                  <span className="text-xs text-muted-foreground">
                    {new Date(m.created_at).toLocaleString()}
                  </span>
                </p>
                <Badge value={m.status} />
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{m.message}</p>
              <div className="mt-2 flex gap-3 text-xs">
                {m.status !== "read" && (
                  <button
                    onClick={() => setMsgStatus.mutate({ id: m.id, status: "read" })}
                    className="text-link hover:underline"
                  >
                    Mark read
                  </button>
                )}
                {m.status !== "resolved" && (
                  <button
                    onClick={() => setMsgStatus.mutate({ id: m.id, status: "resolved" })}
                    className="text-link hover:underline"
                  >
                    Mark resolved
                  </button>
                )}
                <button
                  onClick={() => {
                    if (confirm("Delete this message?")) remove.mutate(m.id);
                  }}
                  className="text-destructive hover:underline"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} last={q.data?.last_page ?? 1} onChange={setPage} />
    </Panel>
  );
}

export function CustomersTab() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const params = { q: search.trim() || undefined, page };
  const q = useQuery({
    queryKey: ["admin", "users", params],
    queryFn: () => api.admin.users(params),
    placeholderData: keepPreviousData,
  });
  const users = q.data?.data ?? [];

  return (
    <Panel
      title="Customers"
      actions={
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Name or email"
          className={`${inputCls} w-52`}
          aria-label="Search customers"
        />
      }
    >
      {q.isError ? (
        <LoadError error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Name</th>
                <th className={thCls}>Email</th>
                <th className={thCls}>Phone</th>
                <th className={thCls}>Role</th>
                <th className={thCls}>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 && (
                <EmptyRow cols={5} text={q.isLoading ? "Loading..." : "No users found."} />
              )}
              {users.map((u) => (
                <tr key={u.id} className="border-t border-border">
                  <td className={`${tdCls} font-medium`}>{u.name}</td>
                  <td className={tdCls}>{u.email}</td>
                  <td className={tdCls}>{u.phone ?? "—"}</td>
                  <td className={tdCls}>{u.role}</td>
                  <td className={tdCls}>
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} last={q.data?.meta.last_page ?? 1} onChange={setPage} />
    </Panel>
  );
}

export function ReviewsTab() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ["admin", "reviews", page],
    queryFn: () => api.admin.reviews({ page }),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteReview(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin"] });
      void qc.invalidateQueries({ queryKey: ["reviews"] });
      void qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Review deleted");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const reviews = q.data?.data ?? [];

  return (
    <Panel title="Reviews">
      {q.isError ? (
        <LoadError error={q.error} onRetry={() => q.refetch()} />
      ) : reviews.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {q.isLoading ? "Loading..." : "No reviews yet."}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {reviews.map((r) => (
            <li key={r.id} className="py-3">
              <p className="text-sm">
                <span className="font-semibold">{r.author}</span> · {"★".repeat(r.rating)}
                <span className="text-muted-foreground">{"★".repeat(5 - r.rating)}</span>{" "}
                <span className="text-xs text-muted-foreground">
                  product #{r.productId} · {new Date(r.createdAt).toLocaleDateString()}
                </span>
              </p>
              <p className="text-sm font-medium">{r.title}</p>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">{r.body}</p>
              <button
                onClick={() => {
                  if (confirm("Delete this review?")) remove.mutate(r.id);
                }}
                className="mt-1 text-xs text-destructive hover:underline"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} last={q.data?.meta.last_page ?? 1} onChange={setPage} />
    </Panel>
  );
}
