CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = _user_id
      AND ur.role = _role
      AND p.status = 'active'
  )
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = _user_id
      AND ur.role::text IN ('super_admin', 'admin', 'editor', 'author')
      AND p.status = 'active'
  )
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = _user_id
      AND ur.role::text = 'super_admin'
      AND p.status = 'active'
  )
$$;

DROP POLICY IF EXISTS "news_i18n_public_read" ON public.news_i18n;
CREATE POLICY "news_i18n_public_read" ON public.news_i18n FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.news n WHERE n.id = news_i18n.news_id AND n.published = true));

DROP POLICY IF EXISTS "project_partners_public_read" ON public.project_partners;
CREATE POLICY "project_partners_public_read" ON public.project_partners FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_partners.project_id AND p.published = true));

DROP POLICY IF EXISTS "tags_public_read" ON public.tags;
CREATE POLICY "tags_public_read" ON public.tags FOR SELECT TO public
USING (EXISTS (
  SELECT 1 FROM public.project_tags pt
  JOIN public.projects p ON p.id = pt.project_id
  WHERE pt.tag_id = tags.id AND p.published = true
));

DROP POLICY IF EXISTS "focus_areas_i18n_public_read" ON public.focus_areas_i18n;
CREATE POLICY "focus_areas_i18n_public_read" ON public.focus_areas_i18n FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.focus_areas f WHERE f.id = focus_areas_i18n.focus_area_id AND f.published = true));

DROP POLICY IF EXISTS "homepage_stats_i18n_public_read" ON public.homepage_stats_i18n;
CREATE POLICY "homepage_stats_i18n_public_read" ON public.homepage_stats_i18n FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.homepage_stats s WHERE s.id = homepage_stats_i18n.stat_id AND s.active = true));

DROP POLICY IF EXISTS "articles_i18n_public_read" ON public.articles_i18n;
CREATE POLICY "articles_i18n_public_read" ON public.articles_i18n FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.articles a WHERE a.id = articles_i18n.article_id AND a.published = true));

DROP POLICY IF EXISTS "homepage_stats_public_read" ON public.homepage_stats;
CREATE POLICY "homepage_stats_public_read" ON public.homepage_stats FOR SELECT TO public
USING (active = true);

DROP POLICY IF EXISTS "site_settings_i18n_public_read" ON public.site_settings_i18n;
CREATE POLICY "site_settings_i18n_public_read" ON public.site_settings_i18n FOR SELECT TO public
USING (setting_id = 1);

DROP POLICY IF EXISTS "project_tags_public_read" ON public.project_tags;
CREATE POLICY "project_tags_public_read" ON public.project_tags FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_tags.project_id AND p.published = true));

DROP POLICY IF EXISTS "albums_i18n_public_read" ON public.albums_i18n;
CREATE POLICY "albums_i18n_public_read" ON public.albums_i18n FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.albums a WHERE a.id = albums_i18n.album_id AND a.published = true));

DROP POLICY IF EXISTS "Public read focus_area_partners" ON public.focus_area_partners;
CREATE POLICY "Public read focus_area_partners" ON public.focus_area_partners FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.focus_areas f WHERE f.id = focus_area_partners.focus_area_id AND f.published = true));

DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
CREATE POLICY "site_settings_public_read" ON public.site_settings FOR SELECT TO public
USING (id = 1);

DROP POLICY IF EXISTS "pages_i18n_public_read" ON public.pages_i18n;
CREATE POLICY "pages_i18n_public_read" ON public.pages_i18n FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.pages p WHERE p.id = pages_i18n.page_id AND p.published = true));

DROP POLICY IF EXISTS "social_links public read" ON public.social_links;
CREATE POLICY "social_links public read" ON public.social_links FOR SELECT TO public
USING (url ~* '^https?://' AND length(trim(platform_name)) > 0 AND length(trim(platform_icon)) > 0);

DROP POLICY IF EXISTS "projects_i18n_public_read" ON public.projects_i18n;
CREATE POLICY "projects_i18n_public_read" ON public.projects_i18n FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = projects_i18n.project_id AND p.published = true));

DROP POLICY IF EXISTS "about_values_i18n_public_read" ON public.about_values_i18n;
CREATE POLICY "about_values_i18n_public_read" ON public.about_values_i18n FOR SELECT TO public
USING (EXISTS (SELECT 1 FROM public.about_values v WHERE v.id = about_values_i18n.value_id AND v.published = true));

DROP POLICY IF EXISTS "tags_i18n_public_read" ON public.tags_i18n;
CREATE POLICY "tags_i18n_public_read" ON public.tags_i18n FOR SELECT TO public
USING (EXISTS (
  SELECT 1 FROM public.project_tags pt
  JOIN public.projects p ON p.id = pt.project_id
  WHERE pt.tag_id = tags_i18n.tag_id AND p.published = true
));

DROP POLICY IF EXISTS "theme_tokens public read" ON public.theme_tokens;
CREATE POLICY "theme_tokens public read" ON public.theme_tokens FOR SELECT TO public
USING (id = 1);