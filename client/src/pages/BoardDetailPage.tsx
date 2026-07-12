import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { createCard, deleteCard, fetchBoard, updateCard } from "../api/boards";
import type { Board, Card } from "../api/types";
import { BoardColumn } from "../components/BoardColumn";

export function BoardDetailPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const [board, setBoard] = useState<Board | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    if (boardId) fetchBoard(boardId).then(setBoard);
  }, [boardId]);

  const cardsByListId = useMemo(() => {
    const map = new Map<string, Card[]>();
    board?.lists.forEach((list) => map.set(list.id, list.cards ?? []));
    return map;
  }, [board]);

  function findListIdForCard(cardId: string): string | undefined {
    for (const [listId, cards] of cardsByListId) {
      if (cards.some((c) => c.id === cardId)) return listId;
    }
    return undefined;
  }

  async function handleAddCard(listId: string, title: string) {
    const card = await createCard(listId, title);
    setBoard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        lists: prev.lists.map((list) =>
          list.id === listId ? { ...list, cards: [...(list.cards ?? []), card] } : list
        ),
      };
    });
  }

  async function handleDeleteCard(cardId: string) {
    await deleteCard(cardId);
    setBoard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        lists: prev.lists.map((list) => ({
          ...list,
          cards: (list.cards ?? []).filter((c) => c.id !== cardId),
        })),
      };
    });
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || !board) return;

    const activeCardId = String(active.id);
    const sourceListId = findListIdForCard(activeCardId);
    if (!sourceListId) return;

    // `over.id` is either another card's id, or a list id when dropped on empty space
    const overIsList = board.lists.some((l) => l.id === over.id);
    const destListId = overIsList ? String(over.id) : findListIdForCard(String(over.id));
    if (!destListId) return;

    setBoard((prev) => {
      if (!prev) return prev;
      const lists = prev.lists.map((list) => ({ ...list, cards: [...(list.cards ?? [])] }));
      const source = lists.find((l) => l.id === sourceListId)!;
      const dest = lists.find((l) => l.id === destListId)!;

      const fromIndex = source.cards!.findIndex((c) => c.id === activeCardId);
      const [movedCard] = source.cards!.splice(fromIndex, 1);
      movedCard.listId = destListId;

      const toIndex = overIsList
        ? dest.cards!.length
        : dest.cards!.findIndex((c) => c.id === over.id);
      dest.cards!.splice(toIndex, 0, movedCard);

      const newPosition = dest.cards!.findIndex((c) => c.id === activeCardId);
      updateCard(activeCardId, { listId: destListId, position: newPosition });

      return { ...prev, lists };
    });
  }

  if (!board) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">読み込み中...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="flex items-center gap-4 border-b border-slate-800 px-6 py-4">
        <Link to="/boards" className="text-slate-400 hover:text-white">
          ← ボード一覧
        </Link>
        <h1 className="text-xl font-semibold">{board.title}</h1>
      </header>

      <main className="overflow-x-auto px-6 py-8">
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex gap-4">
            {board.lists.map((list) => (
              <BoardColumn
                key={list.id}
                list={list}
                cards={cardsByListId.get(list.id) ?? []}
                onAddCard={handleAddCard}
                onDeleteCard={handleDeleteCard}
              />
            ))}
          </div>
        </DndContext>
      </main>
    </div>
  );
}
