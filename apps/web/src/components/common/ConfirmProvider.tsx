"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CircleHelp, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, inputClass } from "@/components/ui/form";

export type ConfirmOptions = {
  title: string;
  text?: React.ReactNode;
  /** What the confirm button says, e.g. "Delete". */
  action: string;
  /** Red, for things that remove or block something. */
  danger?: boolean;
  /** The person has to type this word first. For things that can't be undone. */
  typeToConfirm?: string;
};

export type PromptOptions = Omit<ConfirmOptions, "typeToConfirm"> & {
  input: { label: string; value?: string; type?: "text" | "email" };
};

type Dialogs = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
};

const ConfirmContext = createContext<Dialogs>({ confirm: async () => false, prompt: async () => null });

/** `const confirm = useConfirm(); if (!(await confirm({ title, action }))) return;` */
export const useConfirm = () => useContext(ConfirmContext).confirm;

/** Asks for one line of text; null when cancelled. */
export const usePrompt = () => useContext(ConfirmContext).prompt;

/** The site's "are you sure?" pop-up, used instead of the browser's own confirm and prompt boxes. */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<(ConfirmOptions & Partial<PromptOptions>) | null>(null);
  const [typed, setTyped] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const resolve = useRef<((answer: string | null) => void) | null>(null);

  const ask = useCallback((next: ConfirmOptions & Partial<PromptOptions>) => {
    resolve.current?.(null);
    setTyped(next.input?.value ?? "");
    setOptions(next);
    return new Promise<string | null>((r) => {
      resolve.current = r;
    });
  }, []);
  const dialogs = useMemo<Dialogs>(
    () => ({ confirm: async (o) => (await ask(o)) !== null, prompt: (o) => ask(o) }),
    [ask],
  );

  useEffect(() => {
    if (!options) return;
    // A modal <dialog> keeps the keyboard inside it, closes on Esc and gives focus back afterwards.
    if (!dialog.current?.open) dialog.current?.showModal();
    // Cancel gets the focus, so pressing Enter by accident does nothing.
    (input.current ?? cancel.current)?.focus();
  }, [options]);

  function answer(yes: boolean) {
    resolve.current?.(yes ? typed : null);
    resolve.current = null;
    dialog.current?.close();
    setOptions(null);
  }

  const word = options?.typeToConfirm;
  const ready = !word || typed.trim().toUpperCase() === word.toUpperCase();
  const Icon = options?.danger ? TriangleAlert : CircleHelp;

  return (
    <ConfirmContext.Provider value={dialogs}>
      {children}
      {options && (
        <dialog
          ref={dialog}
          role="alertdialog"
          aria-labelledby="confirm-title"
          aria-describedby={options.text ? "confirm-text" : undefined}
          onClose={() => answer(false)}
          // The form fills the dialog, so a click on the dialog itself is a click outside the box.
          onClick={(e) => e.target === e.currentTarget && answer(false)}
          className="pop-in m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-background text-foreground shadow-xl backdrop:bg-black/50"
        >
          <form
            className="p-5 sm:p-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (ready) answer(true);
            }}
          >
            <div className="flex items-start gap-4">
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-full",
                  options.danger
                    ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                    : "bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="confirm-title" className="text-lg leading-snug font-bold break-words">{options.title}</h2>
                {options.text && (
                  <div id="confirm-text" className="mt-1.5 space-y-2 text-sm leading-relaxed text-muted">{options.text}</div>
                )}
              </div>
            </div>
            {(word || options.input) && (
              <label className="mt-4 block text-sm font-medium">
                {word ? <>Type <span className="font-mono font-bold">{word}</span> to confirm</> : options.input?.label}
                <input
                  ref={input}
                  type={options.input?.type ?? "text"}
                  className={cn(inputClass, "mt-1.5")}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button ref={cancel} type="button" variant="secondary" onClick={() => answer(false)}>
                Cancel
              </Button>
              <Button type="submit" variant={options.danger ? "danger" : "primary"} disabled={!ready}>
                {options.action}
              </Button>
            </div>
          </form>
        </dialog>
      )}
    </ConfirmContext.Provider>
  );
}
