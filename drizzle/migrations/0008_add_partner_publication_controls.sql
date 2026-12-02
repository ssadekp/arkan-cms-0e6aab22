ALTER TABLE public.partners ADD COLUMN published boolean NOT NULL DEFAULT true;
ALTER TABLE public.partners ALTER COLUMN published SET DEFAULT false;

DROP POLICY IF EXISTS "partners_public_read" ON public.partners;
CREATE POLICY "partners_public_read" ON public.partners
  FOR SELECT TO public
  USING (published = true);

DROP POLICY IF EXISTS "Public read partners_i18n" ON public.partners_i18n;
CREATE POLICY "Public read partners_i18n" ON public.partners_i18n
  FOR SELECT TO public
  USING (
    EXISTS (
      SELECT 1
      FROM public.partners AS p
      WHERE p.id = partners_i18n.partner_id
        AND p.published = true
    )
  );