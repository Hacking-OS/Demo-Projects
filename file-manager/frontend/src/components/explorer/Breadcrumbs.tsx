import { ChevronRight, Folder } from "lucide-react";

interface BreadcrumbsProps {
  items: { id: string; name: string }[];
  onNavigate: (folderId: string) => void;
}

export function Breadcrumbs({ items, onNavigate }: BreadcrumbsProps) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={item.id} className="crumbGroup">
          {index > 0 ? <ChevronRight size={14} className="crumbSep" /> : null}
          <button type="button" className="crumbBtn" onClick={() => onNavigate(item.id)}>
            {index === 0 ? <Folder size={14} /> : null}
            {item.name}
          </button>
        </span>
      ))}
    </nav>
  );
}
