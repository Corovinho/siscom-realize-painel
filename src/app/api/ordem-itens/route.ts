import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const numero = Number(searchParams.get("numero"));
  if (!Number.isFinite(numero)) {
    return NextResponse.json({ error: "Número de OS inválido." }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("vw_siscom_ordem_itens")
      .select("*")
      .eq("numero_ordem", numero);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ itens: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao buscar itens.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
