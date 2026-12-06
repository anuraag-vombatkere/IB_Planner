import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/utils/supabase/env";

const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthPage = AUTH_PAGES.includes(pathname);
  if (pathname === "/auth/callback") return NextResponse.next();

  let response = NextResponse.next({ request });

  // Redirects must carry any refreshed session cookies with them.
  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (!isSupabaseConfigured) return isAuthPage ? response : redirectTo("/login");

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (!data.user) return isAuthPage ? response : redirectTo("/login");

  if (isAuthPage) return redirectTo("/");
  if (pathname === "/onboarding") return response;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("onboarding_complete")
    .eq("user_id", data.user.id)
    .maybeSingle();

  // On a query error let the page render its own error rather than
  // sending an existing user back through onboarding.
  if (!error && !profile?.onboarding_complete) return redirectTo("/onboarding");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
