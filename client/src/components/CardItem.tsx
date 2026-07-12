import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Card } from "../api/types";

interface CardItemProps {
  card: Card;
  onDelete: (cardId: string) => void;
}

export function CardItem({ card, onDelete }: CardItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="group rounded-lg bg-slate-800 p-3 text-sm shadow ring-1 ring-slate-700/50 hover:ring-indigo-500"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-white">{card.title}</p>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onDelete(card.id)}
          className="shrink-0 text-slate-500 opacity-0 transition group-hover:opacity-100 hover:text-red-400"
          aria-label="カードを削除"
        >
          ×
        </button>
      </div>
      {card.description && <p className="mt-1 text-xs text-slate-400">{card.description}</p>}
    </div>
  );
}
