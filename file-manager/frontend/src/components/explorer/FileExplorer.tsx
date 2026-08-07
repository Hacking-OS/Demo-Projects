import {
  Copy,
  Download,
  File,
  Folder,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type { FileRecord, Folder as FolderType, ViewMode } from "../../types";

interface ItemActions {
  onOpenFolder: (id: string) => void;
  onDownload: (file: FileRecord) => void;
  onRename: (type: "file" | "folder", id: string, currentName: string) => void;
  onDelete: (type: "file" | "folder", id: string) => void;
  onCopy: (fileId: string) => void;
  onDuplicate: (fileId: string) => void;
}

interface FileExplorerProps extends ItemActions {
  folders: FolderType[];
  files: FileRecord[];
  viewMode: ViewMode;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
}

export function FileExplorer({
  folders,
  files,
  viewMode,
  selectedIds,
  onToggleSelect,
  onOpenFolder,
  onDownload,
  onRename,
  onDelete,
  onCopy,
  onDuplicate,
}: FileExplorerProps) {
  const [menu, setMenu] = useState<{ type: "file" | "folder"; id: string; name: string } | null>(null);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (viewMode === "grid") {
    return (
      <div className="fileGrid">
        {folders.map((folder) => (
          <div key={folder.id} className="gridItem" onDoubleClick={() => onOpenFolder(folder.id)}>
            <Folder size={36} className="gridIcon folderIcon" />
            <span className="gridName">{folder.name}</span>
          </div>
        ))}
        {files.map((file) => (
          <div key={file.id} className="gridItem" onDoubleClick={() => onDownload(file)}>
            <File size={36} className="gridIcon fileIcon" />
            <span className="gridName">{file.name}</span>
            <span className="gridMeta">{formatBytes(file.sizeBytes)}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="fileTable">
      <div className="row rowHeader">
        <span />
        <span>Name</span>
        <span>Size</span>
        <span>Modified</span>
        <span>Actions</span>
      </div>

      {folders.map((folder) => (
        <div className="row" key={folder.id}>
          <span>
            <input
              type="checkbox"
              checked={selectedIds.has(folder.id)}
              onChange={() => onToggleSelect(folder.id)}
            />
          </span>
          <span className="nameCell" onDoubleClick={() => onOpenFolder(folder.id)}>
            <Folder size={16} /> {folder.name}
          </span>
          <span>—</span>
          <span>{new Date(folder.updatedAt).toLocaleString()}</span>
          <span className="actionsCell">
            <button type="button" className="iconBtn" onClick={() => setMenu({ type: "folder", id: folder.id, name: folder.name })}>
              <MoreVertical size={16} />
            </button>
          </span>
        </div>
      ))}

      {files.map((file) => (
        <div className="row" key={file.id}>
          <span>
            <input
              type="checkbox"
              checked={selectedIds.has(file.id)}
              onChange={() => onToggleSelect(file.id)}
            />
          </span>
          <span className="nameCell">
            <File size={16} /> {file.name}
          </span>
          <span>{formatBytes(file.sizeBytes)}</span>
          <span>{new Date(file.updatedAt).toLocaleString()}</span>
          <span className="actionsCell">
            <button type="button" className="iconBtn" onClick={() => onDownload(file)}>
              <Download size={16} />
            </button>
            <button type="button" className="iconBtn" onClick={() => setMenu({ type: "file", id: file.id, name: file.name })}>
              <MoreVertical size={16} />
            </button>
          </span>
        </div>
      ))}

      {menu ? (
        <div className="contextMenu">
          {menu.type === "file" ? (
            <>
              <button type="button" onClick={() => { onDownload({ id: menu.id, name: menu.name } as FileRecord); setMenu(null); }}>
                <Download size={14} /> Download
              </button>
              <button type="button" onClick={() => { onRename(menu.type, menu.id, menu.name); setMenu(null); }}>
                <Pencil size={14} /> Rename
              </button>
              <button type="button" onClick={() => { onCopy(menu.id); setMenu(null); }}>
                <Copy size={14} /> Copy
              </button>
              <button type="button" onClick={() => { onDuplicate(menu.id); setMenu(null); }}>
                <Copy size={14} /> Duplicate
              </button>
              <button type="button" className="danger" onClick={() => { onDelete(menu.type, menu.id); setMenu(null); }}>
                <Trash2 size={14} /> Delete
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => { onOpenFolder(menu.id); setMenu(null); }}>
                <Folder size={14} /> Open
              </button>
              <button type="button" onClick={() => { onRename(menu.type, menu.id, menu.name); setMenu(null); }}>
                <Pencil size={14} /> Rename
              </button>
              <button type="button" className="danger" onClick={() => { onDelete(menu.type, menu.id); setMenu(null); }}>
                <Trash2 size={14} /> Delete
              </button>
            </>
          )}
          <button type="button" className="menuClose" onClick={() => setMenu(null)}>Close</button>
        </div>
      ) : null}
    </div>
  );
}
