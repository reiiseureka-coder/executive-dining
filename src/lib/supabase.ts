import { createClient } from "@supabase/supabase-js";
const url = import.meta.env?.VITE_SUPABASE_URL;
const key = import.meta.env?.VITE_SUPABASE_ANON_KEY;
export const supabase = url && key ? createClient(url, key) : null;

export async function fetchPages<Row>(query: (from: number, to: number) => PromiseLike<{
  data: Row[] | null;
  error: { code: string; message: string } | null;
}>) {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await query(rows.length, rows.length + 99);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
  }
}
