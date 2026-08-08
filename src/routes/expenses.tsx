import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Receipt, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { EmptyState, SectionCard, StatCard } from "@/components/cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate, formatINR } from "@/lib/finance/format";
import { useFinance } from "@/lib/finance/store";
import { CATEGORIES, type Category, type Expense } from "@/lib/finance/types";

export const Route = createFileRoute("/expenses")({
  head: () => ({
    meta: [
      { title: "Expenses – SmartSpend" },
      {
        name: "description",
        content: "Log, edit and review every expense by category to see where your money goes.",
      },
      { property: "og:title", content: "Expenses – SmartSpend" },
      {
        property: "og:description",
        content: "A clear transaction list with categories, search and quick editing.",
      },
    ],
  }),
  component: ExpensesPage;
});

type Draft = { title: string; amount: string; category: Category; date: string };

const emptyDraft = (): Draft => ({
  title: "",
  amount: "",
  category: "Food",
  date: new Date().toISOString().slice(0, 10),
});

function ExpensesPage() {
  const { state, addExpense, updateExpense, deleteExpense } = useFinance();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All" | Category>("All");
  const [editing, setEditing] = useState<Expense | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);

  const filtered = useMemo(() => {
    return state.expenses
      .filter((e) => (filter === "All" ? true : e.category === filter))
      .filter((e) => e.title.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.expenses, filter, query]);

  const total = filtered.reduce((sum, e) => sum + e.amount, 0);

  const openAdd = () => {
    setEditing(null);
    setDraft(emptyDraft());
    setOpen(true);
  };

  const openEdit = (expense: Expense) => {
    setEditing(expense);
    setDraft({
      title: expense.title,
      amount: String(expense.amount),
      category: expense.category,
      date: expense.date,
    });
    setOpen(true);
  };

  const save = () => {
    const amount = Number(draft.amount);
    if (!draft.title.trim() || !Number.isFinite(amount) || amount <= 0) {
      toast.error("Add a title and an amount greater than zero.");
      return;
    }
    const payload = {
      title: draft.title.trim(),
      amount,
      category: draft.category,
      date: draft.date,
    };
    if (editing) {
      updateExpense(editing.id, payload);
      toast.success("Expense updated");
    } else {
      addExpense(payload);
      toast.success("Expense added");
    }
    setOpen(false);
  };

  return (
    <AppShell
      title="Expenses"
      description="Every transaction from this month"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAdd}>
              <Plus className="size-4" /> Add expense
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit expense" : "Add expense"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Groceries"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount (₹)</Label>
                  <Input
                    id="amount"
                    type="number"
                    min={0}
                    placeholder="1200"
                    value={draft.amount}
                    onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={draft.category}
                  onValueChange={(v) => setDraft({ ...draft, category: v as Category })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save}>{editing ? "Save changes" : "Add expense"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Shown total" value={formatINR(total)} icon={Receipt} />
          <StatCard
            label="Transactions"
            value={String(filtered.length)}
            icon={Receipt}
            tone="success"
          />
          <StatCard
            label="Average spend"
            value={formatINR(filtered.length ? total / filtered.length : 0)}
            icon={Receipt}
          />
        </div>

        <SectionCard
          title="Transactions"
          description="Search or filter by category"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="w-44 pl-9"
                  placeholder="Search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Select value={filter} onValueChange={(v) => setFilter(v as "All" | Category)}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All categories</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          }
        >
          {filtered.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No expenses found"
              description="Try a different search or add your first expense for this month."
              action={
                <Button onClick={openAdd}>
                  <Plus className="size-4" /> Add expense
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {filtered.map((expense) => (
                <li
                  key={expense.id}
                  className="flex flex-wrap items-center gap-3 py-3 transition-colors hover:bg-surface/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{expense.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDate(expense.date)}
                    </p>
                  </div>
                  <Badge variant="secondary">{expense.category}</Badge>
                  <p className="w-24 text-right font-semibold tabular-nums">
                    {formatINR(expense.amount)}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${expense.title}`}
                      onClick={() => openEdit(expense)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${expense.title}`}
                      onClick={() => {
                        deleteExpense(expense.id);
                        toast.success("Expense deleted");
                      }}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </AppShell>
  );
}
