import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Mail, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError, errorMessage } from "@/lib/api";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Shopio.bd — Support & Enquiries" },
      {
        name: "description",
        content: "Reach the Shopio.bd support team by email, phone or the contact form.",
      },
      { property: "og:title", content: "Contact Shopio.bd" },
      {
        property: "og:description",
        content: "Reach the Shopio.bd support team by email, phone or the contact form.",
      },
    ],
  }),
  component: ContactPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().email("Invalid email").max(255),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(1000),
});

function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[String(issue.path[0])] = issue.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setSending(true);
    try {
      const res = await api.contact(parsed.data);
      setForm({ name: "", email: "", message: "" });
      toast.success(res.message);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) {
        const errs: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) errs[k] = v[0];
        setErrors(errs);
      }
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto grid max-w-[1000px] gap-6 px-4 pb-12 pt-6 md:grid-cols-2">
        <section>
          <h1 className="text-3xl font-extrabold text-foreground">Contact us</h1>
          <p className="mt-2 text-muted-foreground">
            Questions about an order, a return or selling on Shopio.bd? We&apos;re here to help.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-foreground" /> support@shopio.bd
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-foreground" /> +880 1700 000 000
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-foreground" /> Gulshan 1, Dhaka 1212, Bangladesh
            </li>
          </ul>
        </section>

        <form
          onSubmit={submit}
          className="space-y-3 rounded-md bg-card p-4 shadow-[var(--shadow-card)]"
        >
          {(["name", "email"] as const).map((f) => (
            <div key={f}>
              <label className="mb-1 block text-xs font-semibold capitalize text-foreground">
                {f}
              </label>
              <input
                value={form[f]}
                onChange={(e) => setForm((p) => ({ ...p, [f]: e.target.value }))}
                className="w-full rounded border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
              />
              {errors[f] && <p className="mt-1 text-xs text-destructive">{errors[f]}</p>}
            </div>
          ))}
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">Message</label>
            <textarea
              rows={5}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full rounded border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
            />
            {errors.message && <p className="mt-1 text-xs text-destructive">{errors.message}</p>}
          </div>
          <button
            disabled={sending}
            className="w-full rounded-full bg-[image:var(--gradient-cta)] py-2 text-sm font-bold text-accent-foreground hover:brightness-95 disabled:opacity-60"
          >
            Send message
          </button>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
