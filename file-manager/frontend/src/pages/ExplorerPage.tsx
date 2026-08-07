import { DndContext } from "@dnd-kit/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderPlus, Grid, List, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { fileApi, folderApi } from "../api";
import { Breadcrumbs } from "../components/explorer/Breadcrumbs";
import { FileExplorer } from "../components/explorer/FileExplorer";
import { FolderTree } from "../components/explorer/FolderTree";
import { DropZone } from "../components/upload/DropZone";
import type { ViewMode } from "../types";

export function ExplorerPage() {
  const queryClient = useQueryClient();
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showUpload, setShowUpload] = useState(false);

  const rootQuery = useQuery({
    queryKey: ["root-folder"],
    queryFn: () => folderApi.getRoot(),
  });

  useEffect(() => {
    if (rootQuery.data && !currentFolderId) {
      setCurrentFolderId(rootQuery.data.id);
    }
  }, [rootQuery.data, currentFolderId]);

  const treeQuery = useQuery({
    queryKey: ["folder-tree"],
    queryFn: () => folderApi.getTree(),
  });

  const contentsQuery = useQuery({
    queryKey: ["folder-contents", currentFolderId],
    queryFn: () => folderApi.getChildren(currentFolderId!, { sortBy: "name", sortOrder: "asc" }),
    enabled: !!currentFolderId,
  });

  const refreshAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["folder-tree"] });
    queryClient.invalidateQueries({ queryKey: ["folder-contents"] });
  }, [queryClient]);

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => fileApi.upload(currentFolderId!, files, setProgress),
    onMutate: () => {
      setUploading(true);
      setProgress(0);
    },
    onSuccess: () => {
      toast.success("Upload complete");
      refreshAll();
      setShowUpload(false);
    },
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => {
      setUploading(false);
      setProgress(0);
    },
  });

  const handleRename = async (type: "file" | "folder", id: string, currentName: string) => {
    const name = window.prompt("New name", currentName);
    if (!name || name === currentName) return;
    try {
      if (type === "file") await fileApi.rename(id, name);
      else await folderApi.rename(id, name);
      toast.success("Renamed");
      refreshAll();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleDelete = async (type: "file" | "folder", id: string) => {
    if (!window.confirm("Move to recycle bin?")) return;
    try {
      if (type === "file") await fileApi.delete(id);
      else await folderApi.delete(id);
      toast.success("Moved to recycle bin");
      refreshAll();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleCreateFolder = async () => {
    const name = window.prompt("Folder name");
    if (!name || !currentFolderId) return;
    try {
      await folderApi.create(name, currentFolderId);
      toast.success("Folder created");
      refreshAll();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleBulkDelete = async () => {
    const fileIds = [...selectedIds].filter((id) => contentsQuery.data?.files.some((f) => f.id === id));
    if (!fileIds.length) return;
    if (!window.confirm(`Delete ${fileIds.length} file(s)?`)) return;
    try {
      await fileApi.bulk(fileIds, "delete");
      toast.success("Deleted");
      setSelectedIds(new Set());
      refreshAll();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  if (rootQuery.isLoading || !currentFolderId) {
    return <div className="centered">Loading explorer...</div>;
  }

  return (
    <DndContext>
      <div className="explorerPage">
        <header className="explorerHeader">
          <Breadcrumbs
            items={contentsQuery.data?.breadcrumbs ?? [{ id: currentFolderId, name: "Root" }]}
            onNavigate={setCurrentFolderId}
          />
          <div className="toolbar">
            <button type="button" className="btn secondary" onClick={handleCreateFolder}>
              <FolderPlus size={16} /> New folder
            </button>
            <button type="button" className="btn secondary" onClick={() => setShowUpload((v) => !v)}>
              Upload
            </button>
            {selectedIds.size > 0 ? (
              <button type="button" className="btn danger" onClick={handleBulkDelete}>
                Delete selected
              </button>
            ) : null}
            <button type="button" className="btn iconBtn" onClick={() => setViewMode("list")} aria-label="List view">
              <List size={16} />
            </button>
            <button type="button" className="btn iconBtn" onClick={() => setViewMode("grid")} aria-label="Grid view">
              <Grid size={16} />
            </button>
            <button type="button" className="btn iconBtn" onClick={refreshAll} aria-label="Refresh">
              <RefreshCw size={16} />
            </button>
          </div>
        </header>

        <div className="explorerBody">
          <aside className="treePanel">
            <FolderTree
              folders={treeQuery.data ?? []}
              currentFolderId={currentFolderId}
              onSelect={setCurrentFolderId}
            />
          </aside>

          <section className="contentPanel">
            {showUpload ? (
              <DropZone
                onFiles={(files) => uploadMutation.mutate(files)}
                uploading={uploading}
                progress={progress}
              />
            ) : null}

            {contentsQuery.isLoading ? (
              <div className="skeleton">Loading...</div>
            ) : (
              <FileExplorer
                folders={contentsQuery.data?.folders ?? []}
                files={contentsQuery.data?.files ?? []}
                viewMode={viewMode}
                selectedIds={selectedIds}
                onToggleSelect={(id) =>
                  setSelectedIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  })
                }
                onOpenFolder={setCurrentFolderId}
                onDownload={(file) => fileApi.download(file.id, file.name).catch((e) => toast.error(e.message))}
                onRename={handleRename}
                onDelete={handleDelete}
                onCopy={(id) => fileApi.copy(id).then(refreshAll).catch((e) => toast.error(e.message))}
                onDuplicate={(id) => fileApi.duplicate(id).then(refreshAll).catch((e) => toast.error(e.message))}
              />
            )}
          </section>
        </div>
      </div>
    </DndContext>
  );
}
