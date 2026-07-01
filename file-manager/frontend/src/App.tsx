import { useMemo, useState } from "react";
import { getDownloadUrl, listFiles, uploadFile } from "./api";
import type { FileItem, StorageProvider } from "./types";

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};

function App() {
  const [provider, setProvider] = useState<StorageProvider>("local");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>("");

  const title = useMemo(
    () => (provider === "local" ? "Local Storage" : "Google Drive"),
    [provider],
  );

  const refresh = async () => {
    setLoading(true);
    setError("");
    try {
      const next = await listFiles(provider);
      setFiles(next);
    } catch (err) {
      setError((err as Error).message);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  const onUpload: React.ChangeEventHandler<HTMLInputElement> = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      await uploadFile(provider, file);
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <main className="page">
      <section className="hero">
        <p className="kicker">File Manager</p>
        <h1>Upload and download from local or Google storage.</h1>
        <p className="subtitle">
          Pick a provider, drop files in, and download anytime from one simple dashboard.
        </p>
      </section>

      <section className="panel">
        <div className="toolbar">
          <div className="tabs" role="tablist" aria-label="Storage provider">
            <button
              type="button"
              role="tab"
              aria-selected={provider === "local"}
              className={provider === "local" ? "active" : ""}
              onClick={() => setProvider("local")}
            >
              Local
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={provider === "google"}
              className={provider === "google" ? "active" : ""}
              onClick={() => setProvider("google")}
            >
              Google Drive
            </button>
          </div>

          <div className="actions">
            <label className="uploadBtn">
              {uploading ? "Uploading..." : "Upload file"}
              <input type="file" onChange={onUpload} disabled={uploading} />
            </label>
            <button type="button" onClick={refresh} disabled={loading}>
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>

        <div className="listHead">
          <h2>{title} files</h2>
        </div>

        {error ? <p className="error">{error}</p> : null}

        <div className="fileTable">
          <div className="row rowHeader">
            <span>Name</span>
            <span>Size</span>
            <span>Updated</span>
            <span>Action</span>
          </div>

          {files.length === 0 ? (
            <div className="empty">No files yet. Upload your first file.</div>
          ) : (
            files.map((file) => (
              <div className="row" key={`${file.provider}-${file.id}`}>
                <span title={file.name}>{file.name}</span>
                <span>{formatBytes(file.size)}</span>
                <span>{new Date(file.updatedAt).toLocaleString()}</span>
                <span>
                  <a
                    href={getDownloadUrl(provider, provider === "local" ? file.name : file.id)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Download
                  </a>
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
