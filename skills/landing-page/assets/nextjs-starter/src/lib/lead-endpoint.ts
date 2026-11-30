import 'server-only';

// Where the lead form posts: the Next.js API route, or in a static export (BUILD_MODE=export, for a host without
// Node or without SMTP) the PHP landing boilerplate's handler, copied in by the skill's scripts/add_php_mail.py.
// Read at build time, by server components only.
export function leadEndpoint(): string {
  return process.env.BUILD_MODE === 'export' ? '/partials/form.php' : '/api/lead/';
}
