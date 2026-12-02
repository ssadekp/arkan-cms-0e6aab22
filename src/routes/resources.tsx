import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { FileText, Eye } from "lucide-react";
import { DocumentReader, type ReadableDocument } from "@/components/site/DocumentReader";
import { filterPublishedDocuments } from "@/lib/document-visibility";

type Category = "regulation" | "form" | "achievement";

const LABELS: Record<Category, { ar: string; en: string }> = {
  regulation: { ar: "اللوائح والأنظمة", en: "Regulations" },
  form: { ar: "النماذج والاستمارات", en: "Forms" },
  achievement: { ar: "تقارير الإنجازات", en: "Achievements" },
};

export const Route = createFileRoute("/resources")({
  head: () => ({
    meta: [
      { title: "الوثائق والتقارير — Documents" },
      { name: "description", content: "Charity organization documents, regulations, forms, and achievement reports." },
      { property: "og:title", content: "الوثائق والتقارير — Documents & Reports" },
      { property: "og:description", content: "Browse and read our regulations, forms, and achievement reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <SiteLayout><Body /></SiteLayout>,
});

function Body() {
  const { lang } = useI18n();
  const [tab, setTab] = useState<"all" | Category>("all");
  const [selected, setSelected] = useState<ReadableDocument | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["public-documents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

  const filtered = filterPublishedDocuments(data ?? []).filter(
    (d) => tab === "all" || d.category === tab,
  );

  const title = lang === "ar" ? "الوثائق والتقارير" : "Documents";
  const subtitle =
    lang === "ar"
      ? "تصفح اللوائح والنماذج وتقارير إنجازاتنا"
      : "Browse our regulations, forms, and achievement reports";

  const tabs: { value: "all" | Category; label: string }[] = [
    { value: "all", label: lang === "ar" ? "الكل" : "All" },
    { value: "regulation", label: LABELS.regulation[lang] },
    { value: "form", label: LABELS.form[lang] },
    { value: "achievement", label: LABELS.achievement[lang] },
  ];

  return (
    <div className="container-narrow py-12 md:py-16">
      <header className="text-center mb-8 md:mb-10">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-3 text-muted-foreground">{subtitle}</p>
      </header>

      <div className="flex justify-center mb-8">
        <Tabs value={tab} onValueChange={(v) => setTab(v as any)} dir={lang === "ar" ? "rtl" : "ltr"}>
          <TabsList className="flex-wrap h-auto">
            {tabs.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="text-sm">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 w-full rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">
          {lang === "ar" ? "لا توجد وثائق متاحة" : "No documents available"}
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((doc) => (
            <article
              key={doc.id}
              className="group rounded-lg border border-border/60 bg-card hover:border-primary/60 hover:shadow-md transition-all p-6 flex flex-col"
            >
              <div className="flex items-center justify-center aspect-[4/3] mb-4 bg-muted rounded-md overflow-hidden">
                {doc.image_url ? <img src={doc.image_url} alt={lang === "ar" ? doc.title_ar : doc.title_en} className="h-full w-full object-cover" loading="lazy" /> : <FileText className="h-12 w-12 text-primary" strokeWidth={1.5} />}
              </div>
              <Badge variant="secondary" className="self-start mb-2">
                {LABELS[doc.category as Category][lang]}
              </Badge>
              <h3 className="font-semibold leading-snug flex-1" dir={lang === "ar" ? "rtl" : "ltr"}>
                {lang === "ar" ? (doc.title_ar || doc.title_en) : (doc.title_en || doc.title_ar)}
              </h3>
              <Button variant="ghost" size="sm" className="mt-4 self-start gap-1.5" onClick={() => setSelected(doc)}>
                {lang === "ar" ? "عرض الملف" : "View file"}
                <Eye className="h-3.5 w-3.5" />
              </Button>
            </article>
          ))}
        </div>
      )}
      <DocumentReader document={selected} onClose={() => setSelected(null)} lang={lang} />
    </div>
  );
}
