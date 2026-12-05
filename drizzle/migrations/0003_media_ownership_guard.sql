-- Restrictive policy complements existing permissive policies.
CREATE POLICY "media parent ownership guard" ON public.project_media
AS RESTRICTIVE FOR ALL TO authenticated
USING (
  user_id = auth.uid()
  AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_media.project_id AND p.user_id = auth.uid())
)
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_media.project_id AND p.user_id = auth.uid())
  AND split_part(storage_path, '/', 1) = auth.uid()::text
  AND split_part(storage_path, '/', 2) = project_id::text
);
