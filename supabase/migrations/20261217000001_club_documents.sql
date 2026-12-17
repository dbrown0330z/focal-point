-- Club Documents: admin-only central file storage with folders.
-- Files live in the existing private 'resources' storage bucket under {club_id}/docs/.
-- A resource can point at a club document (resources.club_document_id).

CREATE TABLE club_document_folders (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id     uuid NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  parent_id   uuid REFERENCES club_document_folders(id) ON DELETE CASCADE,
  name        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX club_document_folders_club_idx ON club_document_folders (club_id, parent_id);

CREATE TABLE club_documents (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id        uuid NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  folder_id      uuid REFERENCES club_document_folders(id) ON DELETE CASCADE,
  title          text NOT NULL,
  description    text,
  file_path      text NOT NULL,
  file_name      text NOT NULL,
  file_mime      text,
  file_size      bigint,
  thumbnail_path text,
  created_by     uuid REFERENCES auth.users(id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX club_documents_club_idx ON club_documents (club_id, folder_id);

-- Admin-only via server actions (service role); no direct client access.
ALTER TABLE club_document_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service role bypass" ON club_document_folders FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "service role bypass" ON club_documents FOR ALL USING (auth.role() = 'service_role');

-- Resources that point at a club document (deleting the document removes them).
ALTER TABLE resources
  ADD COLUMN club_document_id uuid REFERENCES club_documents(id) ON DELETE CASCADE;
