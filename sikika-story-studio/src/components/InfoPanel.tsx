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
      className="animate-fade-up delay-3 hidden shrink-0 overflow-hidden rounded-xl border p-5 lg:block lg:w-64"
      style={{
        backgroundColor: "var(--sikika-mint)",
        borderColor: "#cfe6db",
        boxShadow: "var(--sikika-shadow-sm)",
      }}
    >
      <h2
        className="text-sm font-bold uppercase tracking-[0.14em]"
        style={{ color: "var(--sikika-navy)" }}
      >
        Your story stays yours
      </h2>

      <ul className="mt-4 space-y-3">
        {ITEMS.map((item) => (
          <li
            key={item.label}
            className="group flex items-center gap-3 transition-transform duration-300 hover:translate-x-0.5"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110"
              style={{ backgroundColor: "var(--sikika-teal-light)" }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                {item.icon}
              </svg>
            </span>
            <span
              className="text-xs font-medium leading-snug"
              style={{ color: "var(--sikika-navy)" }}
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
