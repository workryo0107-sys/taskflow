import { useState, type FormEvent } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Card, List } from "../api/types";
import { CardItem } from "./CardItem";

interface BoardColumnProps {
  list: List;
  cards: Card[];
  onAddCard: (listId: string, title: string) => void;
  onDeleteCard: (cardId: string) => void;
}

export function BoardColumn({ list, cards, onAddCard, onDeleteCard }: BoardColumnProps) {
  const { setNodeRef } = useDroppable({ id: list.id });
  const [newCardTitle, setNewCardTitle] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!newCardTitle.trim()) return;
    onAddCard(list.id, newCardTitle.trim());
    setNewCardTitle("");
  }

  return (
    <div className="flex w-72 shrink-0 flex-col rounded-xl bg-slate-900 ring-1 ring-slate-800">
      <div className="flex items-center justify-between px-4 py-3">
        <h3 className="font-medium text-white">{list.title}</h3>
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
          {cards.length}
        </span>
      </div>

      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="flex min-h-[60px] flex-1 flex-col gap-2 px-3 pb-3">
          {cards.map((card) => (
            <CardItem key={card.id} card={card} onDelete={onDeleteCard} />
          ))}
        </div>
      </SortableContext>

      <form onSubmit={handleSubmit} className="border-t border-slate-800 p-3">
        <input
          value={newCardTitle}
          onChange={(e) => setNewCardTitle(e.target.value)}
          placeholder="カードを追加"
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-white outline-none focus:border-indigo-500"
        />
      </form>
    </div>
  );
}
