import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { filterPublishedRows, filterRowsByIds } from "@/lib/security-authorization";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const getSiteData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [settings, settingsI18n, stats, statsI18n, navPages, navPagesI18n, menuItems] = await Promise.all([
    sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    sb.from("site_settings_i18n").select("*").eq("setting_id", 1),
    sb.from("homepage_stats").select("*").eq("active", true).order("sort_order"),
    sb.from("homepage_stats_i18n").select("*"),
    sb.from("pages").select("id, slug, show_in_nav, nav_order").eq("show_in_nav", true).eq("published", true).order("nav_order"),
    sb.from("pages_i18n").select("page_id, lang, title"),
    sb.from("menu_items" as any).select("*").eq("published", true).order("position"),
  ]);
  const statIds = new Set((stats.data ?? []).map((row) => row.id));
  const navPageIds = new Set((navPages.data ?? []).map((row) => row.id));
  return {
    settings: settings.data,
    settingsI18n: settingsI18n.data ?? [],
    stats: stats.data ?? [],
    statsI18n: filterRowsByIds(statsI18n.data, "stat_id", statIds),
    navPages: navPages.data ?? [],
    navPagesI18n: filterRowsByIds(navPagesI18n.data, "page_id", navPageIds),
    menuItems: (menuItems.data as any[]) ?? [],
  };
});

export const getHomeData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [focus, focusI18n, projects, projectsI18n, news, newsI18n, partners, partnersI18n, stats, statsI18n] = await Promise.all([
    sb.from("focus_areas").select("*").eq("published", true).order("sort_order"),
    sb.from("focus_areas_i18n").select("*"),
    sb.from("projects").select("*").eq("published", true).order("published_at", { ascending: false, nullsFirst: false }).limit(6),
    sb.from("projects_i18n").select("*"),
    sb.from("news").select("*").eq("published", true).order("published_at", { ascending: false }).limit(3),
    sb.from("news_i18n").select("*"),
    sb.from("partners").select("*").eq("published", true).eq("show_on_home", true).order("sort_order"),
    (sb.from("partners_i18n" as any) as any).select("*"),
    sb.from("homepage_stats").select("*").eq("active", true).order("sort_order"),
    sb.from("homepage_stats_i18n").select("*"),
  ]);
  const focusIds = new Set((focus.data ?? []).map((row) => row.id));
  const projectIds = new Set((projects.data ?? []).map((row) => row.id));
  const newsIds = new Set((news.data ?? []).map((row) => row.id));
  const publicPartners = filterPublishedRows(partners.data);
  const partnerIds = new Set(publicPartners.map((row) => row.id));
  const statIds = new Set((stats.data ?? []).map((row) => row.id));
  return {
    focus: focus.data ?? [],
    focusI18n: filterRowsByIds(focusI18n.data, "focus_area_id", focusIds),
    projects: projects.data ?? [],
    projectsI18n: filterRowsByIds(projectsI18n.data, "project_id", projectIds),
    news: news.data ?? [],
    newsI18n: filterRowsByIds(newsI18n.data, "news_id", newsIds),
    partners: publicPartners,
    partnersI18n: filterRowsByIds(partnersI18n.data as any[], "partner_id", partnerIds),
    stats: stats.data ?? [],
    statsI18n: filterRowsByIds(statsI18n.data, "stat_id", statIds),
  };
});



export const getFocusArea = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const focus = await sb.from("focus_areas").select("*").eq("slug", data.slug).eq("published", true).maybeSingle();
    if (!focus.data) return null;
    const [i18n, projects, projectsI18n, partnerLinks, partners, partnersI18n, allFocus, allFocusI18n] = await Promise.all([
      sb.from("focus_areas_i18n").select("*").eq("focus_area_id", focus.data.id),
      sb.from("projects").select("*").eq("focus_area_id", focus.data.id).eq("published", true).order("published_at", { ascending: false }),
      sb.from("projects_i18n").select("*"),
      (sb.from("focus_area_partners" as any) as any).select("partner_id").eq("focus_area_id", focus.data.id),
      sb.from("partners").select("*").eq("published", true),
      (sb.from("partners_i18n" as any) as any).select("*"),
      sb.from("focus_areas").select("*").eq("published", true).order("sort_order"),
      sb.from("focus_areas_i18n").select("*"),
    ]);
    const partnerIds = new Set(((partnerLinks.data ?? []) as any[]).map((p: any) => p.partner_id));
    const publicPartners = filterPublishedRows(partners.data);
    const linkedPartners = publicPartners.filter((partner) => partnerIds.has(partner.id));
    const linkedPartnerIds = new Set(linkedPartners.map((partner) => partner.id));
    const focusIds = new Set((allFocus.data ?? []).map((row) => row.id));
    focusIds.add(focus.data.id);
    const projectIds = new Set((projects.data ?? []).map((row) => row.id));
    return {
      focus: focus.data,
      i18n: filterRowsByIds(i18n.data, "focus_area_id", new Set([focus.data.id])),
      projects: projects.data ?? [],
      projectsI18n: filterRowsByIds(projectsI18n.data, "project_id", projectIds),
      partners: linkedPartners,
      partnersI18n: filterRowsByIds(partnersI18n.data as any[], "partner_id", linkedPartnerIds),
      allFocus: (allFocus.data ?? []).filter((f) => f.id !== focus.data!.id),
      allFocusI18n: filterRowsByIds(allFocusI18n.data, "focus_area_id", focusIds),
    };
  });


export const getProject = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const project = await sb.from("projects").select("*").eq("slug", data.slug).eq("published", true).maybeSingle();
    if (!project.data) return null;
    const [i18n, partnerLinks, partners, partnersI18n, tagLinks, tags, tagsI18n, focus, focusI18n, allFocus, allFocusI18n, related, relatedI18n] = await Promise.all([
      sb.from("projects_i18n").select("*").eq("project_id", project.data.id),
      sb.from("project_partners").select("partner_id").eq("project_id", project.data.id),
      sb.from("partners").select("*").eq("published", true),
      (sb.from("partners_i18n" as any) as any).select("*"),
      sb.from("project_tags").select("tag_id").eq("project_id", project.data.id),
      sb.from("tags").select("*"),
      sb.from("tags_i18n").select("*"),
      project.data.focus_area_id
        ? sb.from("focus_areas").select("*").eq("id", project.data.focus_area_id).eq("published", true).maybeSingle()
        : Promise.resolve({ data: null } as any),
      project.data.focus_area_id
        ? sb.from("focus_areas_i18n").select("*").eq("focus_area_id", project.data.focus_area_id)
        : Promise.resolve({ data: [] } as any),
      sb.from("focus_areas").select("*").eq("published", true).order("sort_order"),
      sb.from("focus_areas_i18n").select("*"),
      project.data.focus_area_id
        ? sb.from("projects").select("*").eq("published", true).eq("focus_area_id", project.data.focus_area_id).order("published_at", { ascending: false, nullsFirst: false }).limit(7)
        : sb.from("projects").select("*").eq("published", true).order("published_at", { ascending: false, nullsFirst: false }).limit(7),
      sb.from("projects_i18n").select("*"),
    ]);
    const partnerIds = new Set((partnerLinks.data ?? []).map((p) => p.partner_id));
    const publicPartners = filterPublishedRows(partners.data);
    const linkedPartners = publicPartners.filter((partner) => partnerIds.has(partner.id));
    const linkedPartnerIds = new Set(linkedPartners.map((partner) => partner.id));
    const tagIds = new Set((tagLinks.data ?? []).map((t) => t.tag_id));
    const focusIds = new Set((allFocus.data ?? []).map((row) => row.id));
    const relatedIds = new Set((related.data ?? []).map((row) => row.id));
    return {
      project: project.data,
      i18n: i18n.data ?? [],
      partners: linkedPartners,
      partnersI18n: filterRowsByIds(partnersI18n.data as any[], "partner_id", linkedPartnerIds),
      tags: (tags.data ?? []).filter((t) => tagIds.has(t.id)),
      tagsI18n: filterRowsByIds(tagsI18n.data, "tag_id", tagIds),
      focus: (focus as any).data ?? null,
      focusI18n: filterRowsByIds((focusI18n as any).data as any[], "focus_area_id", new Set([project.data.focus_area_id].filter(Boolean) as string[])),
      allFocus: allFocus.data ?? [],
      allFocusI18n: filterRowsByIds(allFocusI18n.data, "focus_area_id", focusIds),
      related: (related.data ?? []).filter((p) => p.id !== project.data!.id).slice(0, 6),
      relatedI18n: filterRowsByIds(relatedI18n.data, "project_id", relatedIds),
    };
  });


export const getProjectsListing = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [projects, projectsI18n, focus, focusI18n, tags, tagsI18n, partners, partnersI18n, tagLinks, partnerLinks] = await Promise.all([
    sb.from("projects").select("*").eq("published", true).order("published_at", { ascending: false, nullsFirst: false }),
    sb.from("projects_i18n").select("*"),
    sb.from("focus_areas").select("*").eq("published", true).order("sort_order"),
    sb.from("focus_areas_i18n").select("*"),
    sb.from("tags").select("*"),
    sb.from("tags_i18n").select("*"),
    sb.from("partners").select("*").eq("published", true).order("sort_order"),
    (sb.from("partners_i18n" as any) as any).select("*"),
    sb.from("project_tags").select("*"),
    sb.from("project_partners").select("*"),
  ]);
  const projectIds = new Set((projects.data ?? []).map((row) => row.id));
  const focusIds = new Set((focus.data ?? []).map((row) => row.id));
  const publishedTagLinks = filterRowsByIds(tagLinks.data, "project_id", projectIds);
  const publicPartners = filterPublishedRows(partners.data);
  const publicPartnerIds = new Set(publicPartners.map((partner) => partner.id));
  const publishedPartnerLinks = filterRowsByIds(
    filterRowsByIds(partnerLinks.data, "project_id", projectIds),
    "partner_id",
    publicPartnerIds,
  );
  const publishedTagIds = new Set(publishedTagLinks.map((row) => row.tag_id));
  return {
    projects: projects.data ?? [],
    projectsI18n: filterRowsByIds(projectsI18n.data, "project_id", projectIds),
    focus: focus.data ?? [],
    focusI18n: filterRowsByIds(focusI18n.data, "focus_area_id", focusIds),
    tags: (tags.data ?? []).filter((row) => publishedTagIds.has(row.id)),
    tagsI18n: filterRowsByIds(tagsI18n.data, "tag_id", publishedTagIds),
    partners: publicPartners,
    partnersI18n: filterRowsByIds(partnersI18n.data as any[], "partner_id", publicPartnerIds),
    tagLinks: publishedTagLinks,
    partnerLinks: publishedPartnerLinks,
  };
});




export const getNewsList = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [news, newsI18n] = await Promise.all([
    sb.from("news").select("*").eq("published", true).order("published_at", { ascending: false }),
    sb.from("news_i18n").select("*"),
  ]);
  const publishedIds = new Set((news.data ?? []).map((row) => row.id));
  return { news: news.data ?? [], newsI18n: filterRowsByIds(newsI18n.data, "news_id", publishedIds) };
});

export const getNewsArticle = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const article = await sb.from("news").select("*").eq("slug", data.slug).eq("published", true).maybeSingle();
    if (!article.data) return null;
    const [i18n, latest, latestI18n] = await Promise.all([
      sb.from("news_i18n").select("*").eq("news_id", article.data.id),
      sb.from("news").select("*").eq("published", true).order("published_at", { ascending: false }).limit(30),
      sb.from("news_i18n").select("*"),
    ]);
    const latestIds = new Set((latest.data ?? []).map((row) => row.id));
    latestIds.add(article.data.id);
    return {
      article: article.data,
      i18n: filterRowsByIds(i18n.data, "news_id", new Set([article.data.id])),
      latest: (latest.data ?? []).filter((n) => n.id !== article.data!.id),
      latestI18n: filterRowsByIds(latestI18n.data, "news_id", latestIds),
    };
  });

export const getTeamMember = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const member = await (sb.from("team_members" as any) as any)
      .select("*").eq("id", data.id).eq("published", true).maybeSingle();
    if (!member.data) return null;
    const i18n = await (sb.from("team_members_i18n" as any) as any).select("*").eq("member_id", data.id);
    return { member: member.data as any, i18n: (i18n.data as any[]) ?? [] };
  });


export const getAlbumsList = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [albums, albumsI18n] = await Promise.all([
    (sb.from("albums" as any) as any).select("*").eq("published", true).order("published_at", { ascending: false }),
    (sb.from("albums_i18n" as any) as any).select("*"),
  ]);
  const publishedIds = new Set(((albums.data as any[]) ?? []).map((row) => row.id));
  return {
    albums: (albums.data as any[]) ?? [],
    albumsI18n: filterRowsByIds((albumsI18n.data as any[]) ?? [], "album_id", publishedIds),
  };
});

export const getAlbum = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const album = await (sb.from("albums" as any) as any)
      .select("*").eq("slug", data.slug).eq("published", true).maybeSingle();
    if (!album.data) return null;
    const i18n = await (sb.from("albums_i18n" as any) as any).select("*").eq("album_id", album.data.id);
    return { album: album.data, i18n: filterRowsByIds((i18n.data as any[]) ?? [], "album_id", new Set([album.data.id])) };
  });

export const getPartners = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [r, i] = await Promise.all([
    sb.from("partners").select("*").eq("published", true).order("sort_order"),
    (sb.from("partners_i18n" as any) as any).select("*"),
  ]);
  const publicPartners = filterPublishedRows(r.data);
  const publicPartnerIds = new Set(publicPartners.map((partner) => partner.id));
  return {
    partners: publicPartners,
    partnersI18n: filterRowsByIds(i.data as any[], "partner_id", publicPartnerIds),
  };
});

export const getAboutExtras = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [values, valuesI18n, team, teamI18n] = await Promise.all([
    (sb.from("about_values" as any) as any).select("*").eq("published", true).order("sort_order"),
    (sb.from("about_values_i18n" as any) as any).select("*"),
    (sb.from("team_members" as any) as any).select("*").eq("published", true).order("sort_order"),
    (sb.from("team_members_i18n" as any) as any).select("*"),
  ]);
  const publishedValueIds = new Set(((values.data as any[]) ?? []).map((row) => row.id));
  return {
    values: (values.data as any[]) ?? [],
    valuesI18n: filterRowsByIds((valuesI18n.data as any[]) ?? [], "value_id", publishedValueIds),
    team: (team.data as any[]) ?? [],
    teamI18n: (teamI18n.data as any[]) ?? [],
  };
});



export const getPage = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const page = await sb.from("pages").select("*").eq("slug", data.slug).eq("published", true).maybeSingle();
    if (!page.data) return null;
    const i18n = await sb.from("pages_i18n").select("*").eq("page_id", page.data.id);
    return { page: page.data, i18n: filterRowsByIds(i18n.data, "page_id", new Set([page.data.id])) };
  });

export const submitContactMessage = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(255),
    subject: z.string().trim().max(200).optional().nullable(),
    message: z.string().trim().min(1).max(2000),
  }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const { error } = await sb.from("contact_messages").insert({
      name: data.name, email: data.email,
      subject: data.subject ?? null, message: data.message,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getArticlesList = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [articles, articlesI18n] = await Promise.all([
    (sb.from("articles" as any) as any).select("*").eq("published", true).order("published_at", { ascending: false }),
    (sb.from("articles_i18n" as any) as any).select("*"),
  ]);
  const publishedIds = new Set(((articles.data as any[]) ?? []).map((row) => row.id));
  return {
    articles: (articles.data as any[]) ?? [],
    articlesI18n: filterRowsByIds((articlesI18n.data as any[]) ?? [], "article_id", publishedIds),
  };
});

export const getArticle = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const article = await (sb.from("articles" as any) as any)
      .select("*").eq("slug", data.slug).eq("published", true).maybeSingle();
    if (!article.data) return null;
    const [i18n, latest, latestI18n] = await Promise.all([
      (sb.from("articles_i18n" as any) as any).select("*").eq("article_id", article.data.id),
      (sb.from("articles" as any) as any).select("*").eq("published", true).order("published_at", { ascending: false }).limit(30),
      (sb.from("articles_i18n" as any) as any).select("*"),
    ]);
    const latestIds = new Set(((latest.data as any[]) ?? []).map((row) => row.id));
    latestIds.add(article.data.id);
    return {
      article: article.data as any,
      i18n: filterRowsByIds((i18n.data as any[]) ?? [], "article_id", new Set([article.data.id])),
      latest: ((latest.data as any[]) ?? []).filter((n: any) => n.id !== article.data.id),
      latestI18n: filterRowsByIds((latestI18n.data as any[]) ?? [], "article_id", latestIds),
    };
  });

export const getVideoAlbumsList = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const [albums, albumsI18n] = await Promise.all([
    (sb.from("video_albums" as any) as any).select("*").eq("published", true).order("published_at", { ascending: false }),
    (sb.from("video_albums_i18n" as any) as any).select("*"),
  ]);
  return { albums: (albums.data as any[]) ?? [], albumsI18n: (albumsI18n.data as any[]) ?? [] };
});

export const getVideoAlbum = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const sb = await admin();
    const album = await (sb.from("video_albums" as any) as any)
      .select("*").eq("slug", data.slug).eq("published", true).maybeSingle();
    if (!album.data) return null;
    const i18n = await (sb.from("video_albums_i18n" as any) as any).select("*").eq("album_id", album.data.id);
    return { album: album.data as any, i18n: (i18n.data as any[]) ?? [] };
  });
