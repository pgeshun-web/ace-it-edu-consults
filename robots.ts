import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  if (!base) return { rules: { userAgent: "*", disallow: ["/"] } };
  return {
    rules: { userAgent: "*", allow: ["/"], disallow: ["/login", "/signup", "/parent-portal", "/school-admin", "/admissions/manage", "/analytics", "/assignments", "/exams", "/classroom", "/courses"] },
    sitemap: `${base.replace(/\/$/, "")}/sitemap.xml`,
  };
}
