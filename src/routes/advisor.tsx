import { createFileRoute } from "@tanstack/react-router";
import { Bot, Send, ShieldCheck, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { askAdvisor, SAMPLE_QUESTIONS, type AdvisorAnswer } from "@/lib/finance/advisor";
import { useFinance } from "@/lib/finance/store";
import { requireAuth } from "@/lib/auth-guard";
export const Route = createFileRoute("/advisor")({
  beforeLoad: async () => {
  await requireAuth();
},
  head: () => ({
    meta: [
      { title: "AI Financial Advisor – SmartSpend" },
      {
        name: "description",
        content:
          "Ask about affordability, savings plans and overspending, and get a clear recommendation with reasons.",
      },
      { property: "og:title", content: "AI Financial Advisor – SmartSpend" },
      {
        property: "og:description",
        content: "Structured answers: recommendation, reason, impact and a suggested action.",
      },
    ],
  }),
  component: AdvisorPage,
});

type Message =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; answer: AdvisorAnswer };

function AdvisorPage() {
  const { state } = useFinance();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking]);

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || thinking) return;
    const id = Math.random().toString(36).slice(2);
    setMessages((m) => [...m, { id, role: "user", text }]);
    setInput("");
    setThinking(true);
    // Small delay so the answer feels considered rather than instant.
    setTimeout(() => {
      const answer = askAdvisor(state, text);
      setMessages((m) => [...m, { id: `${id}-a`, role: "assistant", answer }]);
      setThinking(false);
      inputRef.current?.focus();
    }, 600);
  };

  return (
    <AppShell
      title="AI Financial Advisor"
      description="Ask about affordability, saving plans or where your money goes"
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="card-surface flex min-h-[32rem] flex-col p-5 sm:p-6">
          <div className="flex-1 space-y-5 overflow-y-auto">
            {messages.length === 0 && !thinking && (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
                  <Bot className="size-6" />
                </span>
                <p className="mt-4 font-medium">Ask me about your money</p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  I read your current expenses, budgets and goals, then answer with a
                  recommendation, the reason, the impact and a next step.
                </p>
              </div>
            )}

            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end gap-3">
                  <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                    {message.text}
                  </p>
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
                    <User className="size-4" />
                  </span>
                </div>
              ) : (
                <div key={message.id} className="flex gap-3">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    <Bot className="size-4" />
                  </span>
                  <div className="max-w-[92%] space-y-3">
                    <p className="text-sm font-semibold">{message.answer.title}</p>
                    <AnswerRow label="Recommendation" value={message.answer.recommendation} />
                    <AnswerRow label="Reason" value={message.answer.reason} />
                    <AnswerRow label="Impact" value={message.answer.impact} />
                    <AnswerRow label="Suggested action" value={message.answer.action} />
                  </div>
                </div>
              ),
            )}

            {thinking && (
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary">
                  <Bot className="size-4" />
                </span>
                <span className="animate-pulse">Analyzing your spending…</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            className="mt-5 flex items-end gap-2 border-t border-border pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <Textarea
              ref={inputRef}
              rows={2}
              value={input}
              placeholder="e.g. Can I afford a ₹20,000 phone this month?"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(input);
                }
              }}
              className="min-h-16 resize-none"
            />
            <Button type="submit" size="icon" disabled={thinking} aria-label="Send question">
              <Send className="size-4" />
            </Button>
          </form>
        </div>

        <aside className="space-y-4">
          <div className="card-surface p-5">
            <p className="text-sm font-semibold">Try asking</p>
            <div className="mt-3 space-y-2">
              {SAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => ask(q)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-left text-sm transition-colors hover:bg-secondary"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
          <div className="card-surface flex gap-3 p-5 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-success" />
            <p>
              SmartSpend helps with budgeting and savings planning only. It never gives investment
              or high-risk financial advice.
            </p>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

function AnswerRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 text-sm">{value}</p>
    </div>
  );
}
