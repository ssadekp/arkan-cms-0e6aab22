ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT false;

UPDATE public.documents SET published = true WHERE published = false;

DROP POLICY IF EXISTS "Documents are publicly readable" ON public.documents;
CREATE POLICY "Published documents and staff-readable drafts"
ON public.documents
FOR SELECT
TO public
USING (published OR public.is_staff(auth.uid()));