import { useState } from "react";
import { REACTIONS, reactionCounts } from "../utils/reactions";

export default function ReactionPicker({
  current = "",
  onSelect,
  mode = "menu",
  tone = "light",
}) {
  const [opened, setOpened] = useState(false);
  const chosen = REACTIONS.find((item) => item.type === current) || null;

  const choose = (type, event) => {
    setOpened(false);
    event?.currentTarget?.blur?.();
    onSelect?.(type);
  };

  if (mode === "inline") {
    return (
      <div
        className={`reaction-picker inline ${tone}`}
        role="group"
        aria-label="Cảm xúc"
      >
        {REACTIONS.map((item) => (
          <button
            key={item.type}
            type="button"
            className={item.type === current ? "selected" : ""}
            title={item.label}
            aria-label={item.label}
            aria-pressed={item.type === current}
            onClick={(event) => choose(item.type, event)}
          >
            {item.emoji}
          </button>
        ))}
      </div>
    );
  }

  const coarsePointer =
    typeof window !== "undefined" &&
    window.matchMedia("(hover: none)").matches;

  return (
    <div
      className={`reaction-picker menu ${tone} ${opened ? "open" : ""}`}
      onMouseLeave={() => setOpened(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpened(false);
        }
      }}
    >
      <button
        type="button"
        className={`reaction-picker-trigger ${chosen ? "reacted" : ""}`}
        data-type={chosen?.type || ""}
        onClick={() => {
          if (coarsePointer) {
            setOpened((value) => !value);
            return;
          }

          choose(chosen?.type || "LIKE");
        }}
      >
        {chosen ? `${chosen.emoji} ${chosen.label}` : "👍 Thích"}
      </button>

      <div className="reaction-picker-menu" role="menu">
        <div className="reaction-picker-menu-bar">
          {REACTIONS.map((item) => (
            <button
              key={item.type}
              type="button"
              className={item.type === current ? "selected" : ""}
              title={item.label}
              aria-label={item.label}
              onClick={(event) => choose(item.type, event)}
            >
              {item.emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReactionChips({ entity, onSelect }) {
  const counts = reactionCounts(entity);

  if (!counts.length) return null;

  return (
    <div className="reaction-chips">
      {counts.map((item) => (
        <button
          key={item.type}
          type="button"
          title={item.label}
          onClick={() => onSelect?.(item.type)}
        >
          {item.emoji} {item.count}
        </button>
      ))}
    </div>
  );
}
