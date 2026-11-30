import 'server-only';

// Where the lead form posts: the Next.js API route, or the PHP mail handler in a static export (BUILD_MODE=export,
// for a host without Node or without SMTP). Read at build time, by server components only.
export function leadEndpoint(): string {
  return process.env.BUILD_MODE === 'export' ? '/lead.php' : '/api/lead/';
}
