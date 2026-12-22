import { createClient } from "@supabase/supabase-js";

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Variáveis SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não configuradas.");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function fetchAllRows<T = Record<string, unknown>>(
  viewOrTable: string,
  orderColumn?: string,
  ascending = false
): Promise<T[]> {
  const supabase = getSupabaseAdmin();
  const pageSize = 1000;
  let from = 0;
  const all: T[] = [];

  while (true) {
    let query = supabase.from(viewOrTable).select("*").range(from, from + pageSize - 1);
    if (orderColumn) {
      query = query.order(orderColumn, { ascending, nullsFirst: false });
    }
    const { data, error } = await query;
    if (error) {
      throw new Error(`Erro ao consultar ${viewOrTable}: ${error.message}`);
    }
    const rows = (data ?? []) as T[];
    all.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }

  return all;
}
