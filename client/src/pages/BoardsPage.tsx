import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { createBoard, deleteBoard, fetchBoards } from "../api/boards";
import type { Board } from "../api/types";
import { useAuth } from "../context/AuthContext";

export function BoardsPage() {
  const { user, logout } = useAuth();
  const [boards, setBoards] = useState<Board[]>([]);
  const [title, setTitle] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchBoards()
      .then(setBoards)
      .finally(() => setIsLoading(false));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const board = await createBoard(title.trim());
    setBoards((prev) => [board, ...prev]);
    setTitle("");
  }

  async function handleDelete(id: string) {
    await deleteBoard(id);
    setBoards((prev) => prev.filter((b) => b.id !== id));
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <h1 className="text-xl font-semibold">TaskFlow</h1>
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <span>{user?.name} さん</span>
          <button onClick={logout} className="rounded-lg border border-slate-700 px-3 py-1 hover:bg-slate-800">
            ログアウト
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <form onSubmit={handleCreate} className="mb-8 flex gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="新しいボードのタイトル"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none focus:border-indigo-500"
          />
          <button className="rounded-lg bg-indigo-600 px-4 py-2 font-medium hover:bg-indigo-500">
            作成
          </button>
        </form>

        {isLoading ? (
          <p className="text-slate-400">読み込み中...</p>
        ) : boards.length === 0 ? (
          <p className="text-slate-400">まだボードがありません。上のフォームから作成してください。</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {boards.map((board) => (
              <li
                key={board.id}
                className="group flex items-center justify-between rounded-xl bg-slate-900 p-5 ring-1 ring-slate-800 transition hover:ring-indigo-600"
              >
                <Link to={`/boards/${board.id}`} className="flex-1 font-medium">
                  {board.title}
                </Link>
                <button
                  onClick={() => handleDelete(board.id)}
                  className="ml-3 text-sm text-slate-500 opacity-0 transition group-hover:opacity-100 hover:text-red-400"
                >
                  削除
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
