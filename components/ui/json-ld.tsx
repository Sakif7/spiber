/**
 * Renders a JSON-LD structured-data script. Server component; feed it builders
 * from `@/lib/seo/jsonld` (organizationJsonLd, breadcrumbJsonLd, …), sync or
 * async. `<` is escaped because values can be typed in the admin, and a
 * `</script>` inside one would otherwise end this tag.
 */
export async function JsonLd({ data }: { data: object | Promise<object> }) {
  const json = JSON.stringify(await data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
