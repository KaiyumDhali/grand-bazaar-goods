import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, Heart, MapPin, CreditCard, ShieldCheck, HelpCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SubmitButton, TextField } from "@/components/AuthLayout";
import { LoadError } from "@/components/QueryStatus";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import { ApiError, api, errorMessage } from "@/lib/api";
import type { SavedAddress } from "@/lib/types";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your Account — Shopio.bd" },
      { name: "description", content: "Manage your profile, addresses, orders and wishlist." },
    ],
  }),
  component: AccountPage,
});

function fieldErrors(err: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (err instanceof ApiError && err.status === 422) {
    for (const [k, v] of Object.entries(err.errors)) out[k] = v[0];
  }
  return out;
}

function AccountPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const { count } = useWishlist();

  useEffect(() => {
    if (ready && !user) void navigate({ to: "/login", search: { redirect: "/account" } });
  }, [ready, user, navigate]);

  if (!user) {
    return (
      <div className="min-h-screen bg-muted/30">
        <SiteHeader />
        <main className="mx-auto max-w-[1100px] px-4 py-16 text-center text-sm text-muted-foreground">
          Loading your account...
        </main>
        <SiteFooter />
      </div>
    );
  }

  const tiles = [
    {
      to: "/orders" as const,
      icon: Package,
      title: "Your Orders",
      desc: "Track, cancel or re-order",
    },
    {
      to: "/wishlist" as const,
      icon: Heart,
      title: "Your Wish List",
      desc: `${count} saved item(s)`,
    },
    {
      to: "/cart" as const,
      icon: CreditCard,
      title: "Your Cart",
      desc: "Review items before checkout",
    },
    {
      to: "/help" as const,
      icon: HelpCircle,
      title: "Customer Service",
      desc: "Help with orders & returns",
    },
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1100px] px-2 pb-12 pt-4 md:px-4">
        <h1 className="text-2xl font-extrabold text-foreground">Your Account</h1>
        <p className="mb-4 text-sm text-muted-foreground">
          Signed in as {user.name} ({user.email})
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {tiles.map((t) => (
            <Link
              key={t.title}
              to={t.to}
              className="flex gap-4 rounded-md bg-card p-4 shadow-[var(--shadow-card)] transition hover:shadow-lg"
            >
              <t.icon className="h-8 w-8 shrink-0 text-secondary" />
              <div>
                <h2 className="font-bold text-foreground">{t.title}</h2>
                <p className="text-sm text-muted-foreground">{t.desc}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          <ProfileCard />
          <PasswordCard />
        </div>
        <AddressesCard />
      </main>
      <SiteFooter />
    </div>
  );
}

function ProfileCard() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const updated = await api.auth.updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
      });
      setUser(updated);
      toast.success("Profile updated");
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-md bg-card p-4 shadow-[var(--shadow-card)]"
    >
      <h2 className="font-bold text-foreground">Your profile</h2>
      <TextField
        label="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
        required
      />
      <TextField
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
        required
      />
      <TextField
        label="Phone"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={errors.phone}
      />
      <SubmitButton busy={busy}>Save profile</SubmitButton>
    </form>
  );
}

function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api.auth.changePassword({ currentPassword: current, password: next });
      setCurrent("");
      setNext("");
      toast.success("Password changed. Other devices were signed out.");
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-md bg-card p-4 shadow-[var(--shadow-card)]"
    >
      <h2 className="flex items-center gap-2 font-bold text-foreground">
        <ShieldCheck className="h-4 w-4" /> Login & security
      </h2>
      <TextField
        label="Current password"
        type="password"
        autoComplete="current-password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        error={errors.currentPassword}
        required
      />
      <TextField
        label="New password (min 8 characters)"
        type="password"
        autoComplete="new-password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        error={errors.password}
        minLength={8}
        required
      />
      <SubmitButton busy={busy}>Change password</SubmitButton>
    </form>
  );
}

type AddressDraft = Omit<SavedAddress, "id">;

const emptyAddress: AddressDraft = {
  label: "",
  fullName: "",
  phone: "",
  address: "",
  city: "",
  postalCode: "",
  country: "Bangladesh",
  isDefault: false,
};

function AddressesCard() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["addresses"], queryFn: api.addresses.list });
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);

  const remove = useMutation({
    mutationFn: (id: number) => api.addresses.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["addresses"] });
      toast.success("Address deleted");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <section className="mt-6 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-bold text-foreground">
          <MapPin className="h-4 w-4" /> Your addresses
        </h2>
        {!editing && (
          <button
            onClick={() => setEditing("new")}
            className="flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold hover:bg-muted"
          >
            <Plus className="h-3.5 w-3.5" /> Add address
          </button>
        )}
      </div>

      {editing && (
        <AddressForm
          initial={editing === "new" ? emptyAddress : editing}
          editingId={editing === "new" ? null : editing.id}
          onDone={() => {
            setEditing(null);
            void qc.invalidateQueries({ queryKey: ["addresses"] });
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      {query.isError ? (
        <LoadError error={query.error} onRetry={() => query.refetch()} />
      ) : query.isLoading ? (
        <div className="h-16 animate-pulse rounded bg-muted/60" aria-busy="true" />
      ) : (query.data ?? []).length === 0 && !editing ? (
        <p className="text-sm text-muted-foreground">
          No saved addresses yet. Add one to speed up checkout.
        </p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {(query.data ?? []).map((a) => (
            <li key={a.id} className="rounded border border-border p-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">{a.label || a.fullName}</span>
                {a.isDefault && (
                  <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold text-foreground">
                    Default
                  </span>
                )}
              </div>
              <p className="mt-1 text-muted-foreground">
                {a.fullName} · {a.phone}
                <br />
                {a.address}, {a.city} {a.postalCode}, {a.country}
              </p>
              <div className="mt-2 flex gap-3 text-xs">
                <button onClick={() => setEditing(a)} className="text-link hover:underline">
                  Edit
                </button>
                <button
                  onClick={() => {
                    if (confirm("Delete this address?")) remove.mutate(a.id);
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
    </section>
  );
}

function AddressForm({
  initial,
  editingId,
  onDone,
  onCancel,
}: {
  initial: AddressDraft;
  editingId: number | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState<AddressDraft>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof AddressDraft>(k: K, v: AddressDraft[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = { ...f, label: f.label?.trim() || null };
    try {
      if (editingId === null) await api.addresses.create(body);
      else await api.addresses.update(editingId, body);
      toast.success("Address saved");
      onDone();
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="grid gap-3 rounded border border-border bg-muted/20 p-3 sm:grid-cols-2"
    >
      <TextField
        label="Label (Home, Office...)"
        value={f.label ?? ""}
        onChange={(e) => set("label", e.target.value)}
        error={errors.label}
      />
      <TextField
        label="Full name"
        value={f.fullName}
        onChange={(e) => set("fullName", e.target.value)}
        error={errors.fullName}
        required
      />
      <TextField
        label="Phone"
        value={f.phone}
        onChange={(e) => set("phone", e.target.value)}
        error={errors.phone}
        required
      />
      <TextField
        label="Address"
        value={f.address}
        onChange={(e) => set("address", e.target.value)}
        error={errors.address}
        required
      />
      <TextField
        label="City"
        value={f.city}
        onChange={(e) => set("city", e.target.value)}
        error={errors.city}
        required
      />
      <TextField
        label="Postal code"
        value={f.postalCode}
        onChange={(e) => set("postalCode", e.target.value)}
        error={errors.postalCode}
        required
      />
      <TextField
        label="Country"
        value={f.country}
        onChange={(e) => set("country", e.target.value)}
        error={errors.country}
        required
      />
      <label className="flex items-center gap-2 self-end text-sm">
        <input
          type="checkbox"
          checked={f.isDefault}
          onChange={(e) => set("isDefault", e.target.checked)}
        />
        Make this my default address
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <div className="w-40">
          <SubmitButton busy={busy}>Save address</SubmitButton>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-border px-4 text-sm hover:bg-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
