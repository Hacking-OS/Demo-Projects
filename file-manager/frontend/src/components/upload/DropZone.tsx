import { useDroppable } from "@dnd-kit/core";
import { Upload } from "lucide-react";

interface DropZoneProps {
  onFiles: (files: File[]) => void;
  uploading?: boolean;
  progress?: number;
}

export function DropZone({ onFiles, uploading, progress }: DropZoneProps) {
  const { setNodeRef, isOver } = useDroppable({ id: "drop-zone" });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (files.length) onFiles(files);
  };

  return (
    <div
      ref={setNodeRef}
      className={`dropZone ${isOver ? "over" : ""}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <Upload size={28} />
      <p>{uploading ? `Uploading... ${progress ?? 0}%` : "Drag & drop files here"}</p>
      <label className="btn primary uploadLabel">
        Browse files
        <input
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) onFiles(files);
            e.target.value = "";
          }}
        />
      </label>
      {uploading ? (
        <div className="progressTrack">
          <div className="progressFill" style={{ width: `${progress ?? 0}%` }} />
        </div>
      ) : null}
    </div>
  );
}
