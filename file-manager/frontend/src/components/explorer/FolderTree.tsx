import { Folder, FolderOpen } from "lucide-react";
import type { Folder as FolderType } from "../../types";

interface FolderTreeProps {
  folders: FolderType[];
  currentFolderId: string | null;
  onSelect: (folderId: string) => void;
}

export function FolderTree({ folders, currentFolderId, onSelect }: FolderTreeProps) {
  const roots = folders.filter((f) => !f.parentId || f.name === "Root");
  const childrenOf = (parentId: string | null) =>
    folders.filter((f) => f.parentId === parentId && f.name !== "Root");

  const renderNode = (folder: FolderType, depth = 0) => {
    const children = childrenOf(folder.id);
    const isActive = currentFolderId === folder.id;

    return (
      <div key={folder.id}>
        <button
          type="button"
          className={`treeNode ${isActive ? "active" : ""}`}
          style={{ paddingLeft: `${12 + depth * 16}px` }}
          onClick={() => onSelect(folder.id)}
        >
          {isActive ? <FolderOpen size={16} /> : <Folder size={16} />}
          <span>{folder.name}</span>
        </button>
        {children.map((child) => renderNode(child, depth + 1))}
      </div>
    );
  };

  const displayRoots = roots.length > 0 ? roots : folders.filter((f) => !f.parentId);

  return (
    <div className="folderTree">
      {displayRoots.map((folder) => renderNode(folder))}
    </div>
  );
}
