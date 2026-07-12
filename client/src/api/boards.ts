import { apiClient } from "./client";
import type { Board, Card, List } from "./types";

export async function fetchBoards(): Promise<Board[]> {
  const { data } = await apiClient.get<Board[]>("/boards");
  return data;
}

export async function fetchBoard(boardId: string): Promise<Board> {
  const { data } = await apiClient.get<Board>(`/boards/${boardId}`);
  return data;
}

export async function createBoard(title: string): Promise<Board> {
  const { data } = await apiClient.post<Board>("/boards", { title });
  return data;
}

export async function deleteBoard(boardId: string): Promise<void> {
  await apiClient.delete(`/boards/${boardId}`);
}

export async function createCard(
  listId: string,
  title: string,
  description?: string
): Promise<Card> {
  const { data } = await apiClient.post<Card>(`/boards/lists/${listId}/cards`, {
    title,
    description,
  });
  return data;
}

export async function updateCard(
  cardId: string,
  changes: Partial<Pick<Card, "title" | "description" | "position" | "listId">>
): Promise<Card> {
  const { data } = await apiClient.patch<Card>(`/boards/cards/${cardId}`, changes);
  return data;
}

export async function deleteCard(cardId: string): Promise<void> {
  await apiClient.delete(`/boards/cards/${cardId}`);
}

export async function createList(boardId: string, title: string): Promise<List> {
  const { data } = await apiClient.post<List>(`/boards/${boardId}/lists`, { title });
  return data;
}
