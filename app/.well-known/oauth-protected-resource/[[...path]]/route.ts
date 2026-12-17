import { metadataCorsOptionsRequestHandler, protectedResourceHandler } from "mcp-handler";

// RFC 9728 metadata of the Claude connector: the authorization server is Supabase Auth.
// /.well-known/oauth-protected-resource/api/mcp -> resource = the MCP endpoint's URL.
const handler = protectedResourceHandler({ authServerUrls: [`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1`] });

export { handler as GET };
export const OPTIONS = metadataCorsOptionsRequestHandler();
