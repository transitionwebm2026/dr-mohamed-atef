/** Replace `{key}` placeholders: t('{n} min read', { n: 5 }) → '5 min read'. Safe to import in client components. */
export function t(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}
