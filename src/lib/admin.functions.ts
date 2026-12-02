import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { hasActiveRole, onlyAllowedFields, selectAllowedFields } from "@/lib/security-authorization";

const STAFF_ROLES = ["super_admin", "admin", "editor"] as const;
const ADMIN_ROLES = ["super_admin", "admin"] as const;

async function getActiveAccess(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [profileResult, rolesResult] = await Promise.all([
    supabaseAdmin.from("profiles").select("status").eq("id", userId).maybeSingle(),
    supabaseAdmin.from("user_roles").select("role").eq("user_id", userId),
  ]);
  return {
    status: profileResult.data?.status ?? null,
    roles: (rolesResult.data ?? []).map((row) => row.role),
  };
}

async function assertStaff(userId: string) {
  const access = await getActiveAccess(userId);
  if (!hasActiveRole(access.status, access.roles, STAFF_ROLES)) throw new Error("Forbidden");
  return access;
}

export const getMyRoles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", context.userId);
    return (data ?? []).map((r) => r.role);
  });

/* ---------- ADMIN LIST FETCHERS ---------- */

export const adminListAll = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertStaff(context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    const [pages, pagesI18n, focus, focusI18n, projects, projectsI18n, news, newsI18n, partners, partnersI18n, settings, settingsI18n, stats, statsI18n, tags, tagsI18n, projectTags, projectPartners, focusAreaPartners, albums, albumsI18n, videoAlbums, videoAlbumsI18n, aboutValues, aboutValuesI18n, team, teamI18n, articles, articlesI18n] = await Promise.all([
      sb.from("pages").select("*").order("nav_order"),
      sb.from("pages_i18n").select("*"),
      sb.from("focus_areas").select("*").order("sort_order"),
      sb.from("focus_areas_i18n").select("*"),
      sb.from("projects").select("*").order("created_at", { ascending: false }),
      sb.from("projects_i18n").select("*"),
      sb.from("news").select("*").order("published_at", { ascending: false }),
      sb.from("news_i18n").select("*"),
      sb.from("partners").select("*").order("sort_order"),
      sb.from("partners_i18n" as any).select("*"),
      sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("site_settings_i18n").select("*").eq("setting_id", 1),
      sb.from("homepage_stats").select("*").order("sort_order"),
      sb.from("homepage_stats_i18n").select("*"),
      sb.from("tags").select("*"),
      sb.from("tags_i18n").select("*"),
      sb.from("project_tags").select("*"),
      sb.from("project_partners").select("*"),
      sb.from("focus_area_partners" as any).select("*"),
      sb.from("albums" as any).select("*").order("published_at", { ascending: false }),
      sb.from("albums_i18n" as any).select("*"),
      sb.from("video_albums" as any).select("*").order("published_at", { ascending: false }),
      sb.from("video_albums_i18n" as any).select("*"),
      sb.from("about_values" as any).select("*").order("sort_order"),
      sb.from("about_values_i18n" as any).select("*"),
      sb.from("team_members" as any).select("*").order("sort_order"),
      sb.from("team_members_i18n" as any).select("*"),
      sb.from("articles" as any).select("*").order("published_at", { ascending: false }),
      sb.from("articles_i18n" as any).select("*"),
    ]);
    return {
      pages: pages.data ?? [], pagesI18n: pagesI18n.data ?? [],
      focus: focus.data ?? [], focusI18n: focusI18n.data ?? [],
      projects: projects.data ?? [], projectsI18n: projectsI18n.data ?? [],
      news: news.data ?? [], newsI18n: newsI18n.data ?? [],
      partners: partners.data ?? [], partnersI18n: (partnersI18n.data as any[]) ?? [],
      settings: settings.data, settingsI18n: settingsI18n.data ?? [],
      stats: stats.data ?? [], statsI18n: statsI18n.data ?? [],
      tags: tags.data ?? [], tagsI18n: tagsI18n.data ?? [],
      projectTags: projectTags.data ?? [],
      projectPartners: (projectPartners.data as any[]) ?? [],
      focusAreaPartners: (focusAreaPartners.data as any[]) ?? [],
      albums: (albums.data as any[]) ?? [], albumsI18n: (albumsI18n.data as any[]) ?? [],
      videoAlbums: (videoAlbums.data as any[]) ?? [], videoAlbumsI18n: (videoAlbumsI18n.data as any[]) ?? [],
      about_values: (aboutValues.data as any[]) ?? [], about_valuesI18n: (aboutValuesI18n.data as any[]) ?? [],
      team_members: (team.data as any[]) ?? [], team_membersI18n: (teamI18n.data as any[]) ?? [],
      articles: (articles.data as any[]) ?? [], articlesI18n: (articlesI18n.data as any[]) ?? [],
    };
  });



/* ---------- SETTINGS ---------- */

const settingsSchema = z.object({
  scope: z.enum(["settings", "homepage", "about", "contact"]).optional().default("settings"),
  logo_url: z.string().nullable().optional(),
  favicon_url: z.string().nullable().optional(),
  primary_color: z.string().min(1),
  accent_color: z.string().min(1),
  default_language: z.enum(["ar", "en"]),
  language_mode: z.enum(["single", "dual"]).optional(),
  hidden_modules: z.array(z.string().max(40)).max(50).optional(),

  contact_email: z.string().nullable().optional(),
  contact_phone: z.string().nullable().optional(),
  seo_og_image: z.string().nullable().optional(),
  hero_image: z.string().nullable().optional(),
  hero_slides: z.array(z.string()).optional().default([]),
  about_image: z.string().nullable().optional(),
  home_about_image: z.string().nullable().optional(),
  map_embed_url: z
    .string()
    .nullable()
    .optional()
    .refine(
      (v) => {
        if (!v) return true;
        try {
          const u = new URL(v);
          if (u.protocol !== "https:") return false;
          return ["www.google.com", "maps.google.com", "www.openstreetmap.org"].includes(u.hostname);
        } catch {
          return false;
        }
      },
      { message: "Only Google Maps or OpenStreetMap embed URLs are allowed" },
    ),
  sponsorship_url: z.string().nullable().optional(),
  head_scripts: z.string().nullable().optional(),
  show_all_sections: z.boolean().optional(),
  show_focus_areas: z.boolean().optional(),
  show_projects: z.boolean().optional(),
  show_news: z.boolean().optional(),
  show_documents: z.boolean().optional(),
  show_partners: z.boolean().optional(),
  show_stats: z.boolean().optional(),
  visitor_counter_enabled: z.boolean().optional(),
  visitor_count_start: z.number().int().nonnegative().optional(),
  donation_enabled: z.boolean().optional(),
  donation_currency: z.string().max(10).optional(),
  donation_amounts: z.array(z.number().positive()).max(8).optional(),
  social_links: z.record(z.string(), z.string()),


  i18n: z.array(z.object({
    lang: z.enum(["ar", "en"]),
    site_name: z.string(),
    site_title: z.string().optional().default(""),
    admin_sidebar_name: z.string().optional().default(""),
    about_title: z.string().optional().default(""),
    tagline: z.string(),
    about_short: z.string(),
    about_body: z.string().optional().default(""),
    footer_text: z.string(),
    seo_title: z.string(),
    seo_description: z.string(),
    address: z.string(),
    sponsorship_text: z.string().optional().default(""),
    hero_quote: z.string().optional().default(""),
    hero_title: z.string().optional().default(""),
    hero_description: z.string().optional().default(""),
    hero_tagline: z.string().optional().default(""),
    home_about_title: z.string().optional().default(""),
    home_about_text: z.string().optional().default(""),
    donate_title: z.string().optional().default(""),
    donate_description: z.string().optional().default(""),
    donate_thanks: z.string().optional().default(""),
    donate_payment_info: z.string().optional().default(""),
    faq_title: z.string().optional().default(""),
    faq_description: z.string().optional().default(""),
  })),

});


export const saveSiteSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => settingsSchema.parse(d))
  .handler(async ({ data, context }) => {
    const access = await getActiveAccess(context.userId);
    const allowedRoles = data.scope === "settings" ? ADMIN_ROLES : STAFF_ROLES;
    if (!hasActiveRole(access.status, access.roles, allowedRoles)) throw new Error("Forbidden");
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    const { i18n, scope, ...root } = data;

    const rootFields = {
      homepage: ["hero_image", "home_about_image", "hero_slides", "show_all_sections", "show_focus_areas", "show_projects", "show_news", "show_documents", "show_partners", "show_stats"],
      about: ["about_image"],
      contact: ["contact_email", "contact_phone", "map_embed_url"],
    } as const;
    const i18nFields = {
      homepage: ["hero_quote", "hero_title", "hero_description", "hero_tagline", "home_about_title", "home_about_text"],
      about: ["about_title", "tagline", "about_short", "about_body"],
      contact: ["address"],
    } as const;

    if (scope === "settings") {
      await sb.from("site_settings").upsert({ id: 1, ...root });
    } else {
      const { data: currentSettings } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
      const safeRoot = selectAllowedFields(root as Record<string, unknown>, rootFields[scope]);
      await sb.from("site_settings").upsert({ ...(currentSettings ?? {}), id: 1, ...safeRoot } as any);
    }

    for (const row of i18n) {
      if (scope === "settings") {
        await sb.from("site_settings_i18n").upsert({ setting_id: 1, ...row });
      } else {
        const { data: currentTranslation } = await sb.from("site_settings_i18n")
          .select("*").eq("setting_id", 1).eq("lang", row.lang).maybeSingle();
        const safeTranslation = selectAllowedFields(row as Record<string, unknown>, i18nFields[scope]);
        await sb.from("site_settings_i18n").upsert({
          ...(currentTranslation ?? {}),
          setting_id: 1,
          lang: row.lang,
          ...safeTranslation,
        } as any);
      }
    }
    return { ok: true };
  });

/* ---------- GENERIC CRUD ---------- */

const resourceSchema = z.object({
  table: z.enum(["pages", "focus_areas", "projects", "news", "partners", "homepage_stats", "albums", "video_albums", "about_values", "team_members", "articles"]),
  id: z.string().uuid().nullable(),
  values: z.record(z.string(), z.any()),
  i18n: z.array(z.object({ lang: z.enum(["ar", "en"]) }).passthrough()).optional(),
});

const resourceWritableFields: Record<string, readonly string[]> = {
  pages: ["slug", "hero_image", "show_in_nav", "nav_order", "published"],
  focus_areas: ["slug", "hero_image", "gallery", "sort_order", "published", "icon"],
  projects: ["slug", "hero_image", "gallery", "focus_area_id", "sort_order", "published", "status", "latitude", "longitude"],
  news: ["slug", "hero_image", "gallery", "published"],
  partners: ["name", "logo_url", "website_url", "show_on_home", "sort_order", "published"],
  homepage_stats: ["icon", "value", "sort_order", "active"],
  albums: ["slug", "cover_image", "gallery", "published"],
  video_albums: ["slug", "cover_image", "videos", "published"],
  about_values: ["icon", "image", "sort_order", "published"],
  team_members: ["photo", "sort_order", "published"],
  articles: ["slug", "hero_image", "gallery", "published"],
};

const translationWritableFields: Record<string, readonly string[]> = {
  pages: ["title", "body", "seo_title", "seo_description"],
  focus_areas: ["title", "description"],
  projects: ["title", "description", "city"],
  news: ["title", "description", "body"],
  partners: ["name"],
  homepage_stats: ["label"],
  albums: ["title", "description"],
  video_albums: ["title", "description"],
  about_values: ["title", "description"],
  team_members: ["name", "description", "position", "role"],
  articles: ["title", "description", "body"],
};

const i18nKeyMap: Record<string, { table: string; fk: string }> = {
  pages: { table: "pages_i18n", fk: "page_id" },
  focus_areas: { table: "focus_areas_i18n", fk: "focus_area_id" },
  projects: { table: "projects_i18n", fk: "project_id" },
  news: { table: "news_i18n", fk: "news_id" },
  albums: { table: "albums_i18n", fk: "album_id" },
  video_albums: { table: "video_albums_i18n", fk: "album_id" },
  articles: { table: "articles_i18n", fk: "article_id" },
  homepage_stats: { table: "homepage_stats_i18n", fk: "stat_id" },
  partners: { table: "partners_i18n", fk: "partner_id" },
  about_values: { table: "about_values_i18n", fk: "value_id" },
  team_members: { table: "team_members_i18n", fk: "member_id" },
};


export const saveResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => resourceSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    const tbl = sb.from(data.table as any) as any;
    const values = onlyAllowedFields(data.values, resourceWritableFields[data.table] ?? []);
    let recordId = data.id;
    if (recordId) {
      const { error } = await tbl.update(values).eq("id", recordId);
      if (error) throw new Error(error.message);
    } else {
      const { data: ins, error } = await tbl.insert(values).select("id").single();
      if (error) throw new Error(error.message);
      recordId = ins.id as string;
    }
    const map = i18nKeyMap[data.table];
    if (map && data.i18n) {
      for (const row of data.i18n) {
        const payload = {
          [map.fk]: recordId,
          ...onlyAllowedFields(row as Record<string, unknown>, ["lang", ...(translationWritableFields[data.table] ?? [])]),
        };
        await (sb.from(map.table as any) as any).upsert(payload);
      }
    }

    return { id: recordId };
  });

export const deleteResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      table: z.enum(["pages", "focus_areas", "projects", "news", "partners", "homepage_stats", "albums", "video_albums", "about_values", "team_members", "articles"]),
      id: z.string().uuid(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    const { error } = await (sb.from(data.table as any) as any).delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- TAGS ---------- */

export const saveTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid().nullable(),
    slug: z.string().min(1),
    name_ar: z.string(),
    name_en: z.string(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    let id = data.id;
    if (id) {
      const { error } = await sb.from("tags").update({ slug: data.slug }).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { data: ins, error } = await sb.from("tags").insert({ slug: data.slug }).select("id").single();
      if (error) throw new Error(error.message);
      id = ins.id as string;
    }
    await sb.from("tags_i18n").upsert({ tag_id: id, lang: "ar", name: data.name_ar });
    await sb.from("tags_i18n").upsert({ tag_id: id, lang: "en", name: data.name_en });
    return { id };
  });

export const deleteTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    const { error } = await sb.from("tags").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setProjectTags = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    project_id: z.string().uuid(),
    tag_ids: z.array(z.string().uuid()),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    await sb.from("project_tags").delete().eq("project_id", data.project_id);
    if (data.tag_ids.length > 0) {
      const rows = data.tag_ids.map((tag_id) => ({ project_id: data.project_id, tag_id }));
      const { error } = await sb.from("project_tags").insert(rows);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

/* ---------- PARTNER LINKS ---------- */

export const setProjectPartners = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    project_id: z.string().uuid(),
    partner_ids: z.array(z.string().uuid()),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    await sb.from("project_partners").delete().eq("project_id", data.project_id);
    if (data.partner_ids.length > 0) {
      const rows = data.partner_ids.map((partner_id) => ({ project_id: data.project_id, partner_id }));
      const { error } = await sb.from("project_partners").insert(rows);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const setFocusAreaPartners = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    focus_area_id: z.string().uuid(),
    partner_ids: z.array(z.string().uuid()),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    await (sb.from("focus_area_partners" as any) as any).delete().eq("focus_area_id", data.focus_area_id);
    if (data.partner_ids.length > 0) {
      const rows = data.partner_ids.map((partner_id) => ({ focus_area_id: data.focus_area_id, partner_id }));
      const { error } = await (sb.from("focus_area_partners" as any) as any).insert(rows);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });
