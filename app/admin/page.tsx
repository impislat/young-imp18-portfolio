import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PortfolioManager from "./portfolio-manager";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: allowed } = await supabase.from("portfolio_admins").select("email").eq("email", user.email?.toLowerCase() ?? "").maybeSingle();
  if (!allowed) redirect("/admin/login?error=not-authorized");

  const { data: tracks } = await supabase.from("portfolio_tracks").select("*").order("sort_order").order("created_at", { ascending: false });
  return <main className="admin-shell admin-wide">
    <header className="admin-top"><a className="wordmark" href="/">YI<span>18</span></a><div><span className="admin-muted">{user.email}</span><form action="/auth/signout" method="post"><button className="text-button">Выйти ↗</button></form></div></header>
    <div className="admin-heading"><span className="section-index">[ OWNER DASHBOARD ]</span><h1>Управление<br/><em>портфолио.</em></h1><p className="admin-muted">Публикуй работы, редактируй описания и управляй аудио.</p></div>
    <PortfolioManager initialTracks={tracks ?? []} />
  </main>;
}
