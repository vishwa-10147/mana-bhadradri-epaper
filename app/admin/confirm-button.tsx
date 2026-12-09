"use client";

export default function ConfirmButton({ action, message, children }: {
  action: () => Promise<void>;
  message: string;
  children: React.ReactNode;
}) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      <button className="rounded border border-red-300 px-2 py-1 text-red-700">{children}</button>
    </form>
  );
}
