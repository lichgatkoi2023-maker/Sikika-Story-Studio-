const ITEMS = [
  {
    label: "No pressure to answer",
    icon: (
      <path
        d="M6 8V6a4 4 0 118 0v2m-9 0h10a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V9a1 1 0 011-1z"
        stroke="var(--sikika-teal)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    ),
  },
  {
    label: "Review and edit the draft",
    icon: (
      <path
        d="M7 4h7l3 3v13a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1z M9 10h6 M9 13h6 M9 16h3"
        stroke="var(--sikika-teal)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    ),
  },
  {
    label: "Choose to keep it private",
    icon: (
      <path
        d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"
        stroke="var(--sikika-teal)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    ),
  },
];

export function InfoPanel() {
  return (
    <aside
      className="hidden shrink-0 rounded-xl border p-6 lg:block lg:w-72"
      style={{
        backgroundColor: "var(--sikika-mint)",
        borderColor: "#cfe6db",
      }}
    >
      <h2
        className="text-lg font-bold"
        style={{ color: "var(--sikika-navy)" }}
      >
        Your story stays yours
      </h2>

      <ul className="mt-5 space-y-4">
        {ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: "var(--sikika-teal-light)" }}
            >
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
                {item.icon}
              </svg>
            </span>
            <span
              className="text-sm font-medium"
              style={{ color: "var(--sikika-navy)" }}
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 border-t pt-4" style={{ borderColor: "#cfe6db" }}>
        
      </div>
    </aside>
  );
}
