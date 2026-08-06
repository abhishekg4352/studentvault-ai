export interface OwnedDocument {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  type: string;
  storage_path: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  course: string | null;
  is_starred: boolean;
  created_at: string;
  updated_at: string;
}
