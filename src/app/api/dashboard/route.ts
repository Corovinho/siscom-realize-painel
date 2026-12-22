import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { fetchAllRows } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const [
      ordens,
      clientes,
      receber,
      pagar,
      caixa,
      bancos,
      produtos,
      vendas,
      syncStatus,
    ] = await Promise.all([
      fetchAllRows("vw_siscom_ordens", "numero", false),
      fetchAllRows("vw_siscom_clientes", "nome", true),
      fetchAllRows("vw_siscom_receber", "data_vencimento", false),
      fetchAllRows("vw_siscom_pagar", "data_vencimento", false),
      fetchAllRows("vw_siscom_caixa", "data", false),
      fetchAllRows("vw_siscom_contas_bancarias", "codigo", true),
      fetchAllRows("vw_siscom_produtos", "descricao", true),
      fetchAllRows("vw_siscom_vendas", "numero", false),
      fetchAllRows("siscom_sync_status", "tabela", true),
    ]);

    return NextResponse.json({
      ordens,
      clientes,
      receber,
      pagar,
      caixa,
      bancos,
      produtos,
      vendas,
      syncStatus,
      loadedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro interno ao carregar dados.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
