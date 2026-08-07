import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { recycleBinApi } from "../api";
import { useAuth } from "../context/AuthContext";

export function RecycleBinPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["recycle-bin"],
    queryFn: () => recycleBinApi.list(),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["recycle-bin"] });

  const restore = async (type: "file" | "folder", id: string) => {
    try {
      await recycleBinApi.restore(type, [id]);
      toast.success("Restored");
      refresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const permanentDelete = async (type: "file" | "folder", id: string) => {
    if (!window.confirm("Permanently delete? This cannot be undone.")) return;
    try {
      await recycleBinApi.permanentDelete(type, id);
      toast.success("Permanently deleted");
      refresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="pagePanel">
      <header className="pageHeader">
        <h1>Recycle Bin</h1>
        <p>Restore deleted files and folders</p>
      </header>

      {query.isLoading ? (
        <div className="skeleton">Loading...</div>
      ) : (
        <div className="fileTable">
          <div className="row rowHeader">
            <span>Type</span>
            <span>Name</span>
            <span>Deleted</span>
            <span>Actions</span>
          </div>

          {(query.data?.folders ?? []).map((folder) => (
            <div className="row" key={folder.id}>
              <span>Folder</span>
              <span>{folder.name}</span>
              <span>{folder.deletedAt ? new Date(folder.deletedAt).toLocaleString() : "—"}</span>
              <span className="actionsCell">
                <button type="button" className="btn secondary" onClick={() => restore("folder", folder.id)}>
                  <RotateCcw size={14} /> Restore
                </button>
                {user?.role === "ADMIN" ? (
                  <button type="button" className="btn danger" onClick={() => permanentDelete("folder", folder.id)}>
                    <Trash2 size={14} /> Purge
                  </button>
                ) : null}
              </span>
            </div>
          ))}

          {(query.data?.files ?? []).map((file) => (
            <div className="row" key={file.id}>
              <span>File</span>
              <span>{file.name}</span>
              <span>{file.deletedAt ? new Date(file.deletedAt).toLocaleString() : "—"}</span>
              <span className="actionsCell">
                <button type="button" className="btn secondary" onClick={() => restore("file", file.id)}>
                  <RotateCcw size={14} /> Restore
                </button>
                {user?.role === "ADMIN" ? (
                  <button type="button" className="btn danger" onClick={() => permanentDelete("file", file.id)}>
                    <Trash2 size={14} /> Purge
                  </button>
                ) : null}
              </span>
            </div>
          ))}

          {!query.data?.files.length && !query.data?.folders.length ? (
            <div className="empty">Recycle bin is empty</div>
          ) : null}
        </div>
      )}
    </div>
  );
}
