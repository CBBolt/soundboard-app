import { useEffect, useRef, useState } from "react";

type DropdownItem = {
  label: React.ReactNode;
  button?: boolean;
  dataTour?: string;
  onClick?: () => void;
} & React.HTMLAttributes<HTMLDivElement>;

type DropdownProps = {
  label: React.ReactNode;
  items: DropdownItem[];
  triggerClassName?: string; // Defaults to "primary"
  triggerTooltip?: string;
  /** Tutorial target (data-tour) for the trigger button. */
  triggerTour?: string;
  align?: "left" | "right"; // Which edge of the trigger the menu lines up with
};

export default function Dropdown({
  label,
  items,
  triggerClassName = "primary",
  triggerTooltip,
  triggerTour,
  align = "left",
  ...props
}: DropdownProps) {
  const [open, setOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);

  // -----------------------------------
  // Click outside
  // -----------------------------------

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!rootRef.current) return;

      if (!rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // -----------------------------------
  // Render
  // -----------------------------------

  return (
    <div
      ref={rootRef}
      style={{
        position: "relative",
        display: "flex",
      }}
    >
      {/* Trigger */}

      <button
        className={triggerClassName}
        data-tooltip={triggerTooltip}
        data-tour={triggerTour}
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
      >
        {label}
      </button>

      {/* Menu */}

      {open && (
        <div
          {...props}
          style={{
            position: "absolute",

            top: "calc(100% + 6px)",
            [align]: 0,

            minWidth: 180,

            background: "var(--surface-2)",

            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",

            overflow: "hidden",

            boxShadow: "var(--shadow)",

            zIndex: 1000,
          }}
        >
          {items.map((item, i) => (
            <div key={i} data-tour={item.dataTour ?? ""}>
              {item.button ? (
                <button
                  key={i}
                  className="ghost"
                  onClick={() => {
                    item.onClick?.();
                    setOpen(false);
                  }}
                  style={{
                    width: "100%",
                    padding: "10px",
                    justifyContent: "start",
                    borderRadius: 0,
                  }}
                >
                  {item.label}
                </button>
              ) : (
                <div>{item.label}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
