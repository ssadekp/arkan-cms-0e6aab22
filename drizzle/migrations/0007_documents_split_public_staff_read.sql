DROP POLICY IF EXISTS "Published documents and staff-readable drafts" ON public.documents;

CREATE POLICY "Published documents are publicly readable"
ON public.documents
FOR SELECT
TO public
USING (published);

CREATE POLICY "Staff can read document drafts"
ON public.documents
FOR SELECT
TO authenticated
USING (public.is_staff(auth.uid()));

GRANT SELECT ON public.documents TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;