import { readFile } from "node:fs/promises";

const required = [
  "name", "genre", "region", "area", "address", "nearest_station",
  "private_room_type", "status",
];
const choices = {
  region: ["関東", "関西", "東海", "九州", "北海道・東北", "中国・四国"],
  private_room_type: ["完全個室", "半個室", "部屋個室", "なし"],
  status: ["draft", "published", "withdrawn"],
  reservation_status: ["可能", "不可能", "要予約"],
  smoking_policy: ["喫煙可", "喫煙室あり", "禁煙"],
};
const arrays = ["tags", "payment_methods", "recommended_for"];
const booleans = ["drink_all_inclusive", "parking_available", "receipt_available"];
const specKeys = ["service_quality", "quietness", "access_ease", "confidentiality", "ambiance"];
const ratings = ["service_level", "taxi_ease", ...specKeys.map((key) => `spec_${key}`)];
const integers = ["avg_price_per_person", "review_count", "capacity", "overall_business_score", ...ratings];
const known = new Set([
  ...required, ...Object.keys(choices), ...arrays, ...booleans, ...integers,
  "name_en", "private_room_detail", "course_type", "price_range", "avg_rating",
  "image_url", "description", "tel", "open_hours", "closed_days",
  "private_room_capacity", "dress_code", "reservation_url",
]);

function parseCsv(input, errors) {
  const lines = input.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
  const records = [];
  let recordLine = 1;
  let cells = [];
  let cell = "";
  let state = "start";

  for (const [index, line] of lines.entries()) {
    const lineNumber = index + 1;
    if (state !== "quoted" && !cells.length && !cell &&
        (!line.trim() || (!records.length && line.startsWith("#")))) {
      continue;
    }
    if (state !== "quoted") recordLine = lineNumber;

    for (let column = 0; column < line.length; column++) {
      const char = line[column];
      if (state === "quoted") {
        if (char === '"' && line[column + 1] === '"') {
          cell += '"';
          column++;
        } else if (char === '"') {
          state = "closed";
        } else {
          cell += char;
        }
      } else if (char === ",") {
        cells.push(cell);
        cell = "";
        state = "start";
      } else if (state === "start" && char === '"') {
        state = "quoted";
      } else {
        if (state === "closed" || char === '"') {
          errors.push(`行 ${lineNumber}: CSV の引用符が不正です。`);
        }
        cell += char;
        state = "text";
      }
    }

    if (state === "quoted") {
      cell += "\n";
    } else {
      records.push({ line: recordLine, cells: [...cells, cell] });
      cells = [];
      cell = "";
      state = "start";
    }
  }

  if (state === "quoted") errors.push(`行 ${recordLine}: CSV の引用符が閉じていません。`);
  return records;
}

function convert(column, value, report) {
  if (value === "") return null;
  if (choices[column] && !choices[column].includes(value)) {
    report(`${column} は ${choices[column].join(" / ")} のいずれかを指定してください。`);
  }
  if (arrays.includes(column)) return value.split("|").map((item) => item.trim()).filter(Boolean);
  if (booleans.includes(column)) {
    if (value !== "true" && value !== "false") report(`${column} は true または false を指定してください。`);
    return value === "true";
  }
  if (integers.includes(column) || column === "avg_rating") {
    const decimal = column === "avg_rating";
    const pattern = decimal ? /^[0-9]+(?:\.[0-9]{1,2})?$/ : /^[0-9]+$/;
    const min = decimal || ratings.includes(column) ? 1 : 0;
    const max = decimal || ratings.includes(column) ? 5
      : column === "overall_business_score" ? 100 : 2147483647;
    const number = Number(value);
    if (!pattern.test(value) || number < min || number > max) {
      report(`${column} は ${min}〜${max} の半角${decimal ? "数字（小数点以下2桁まで）" : "整数"}を指定してください。`);
    }
    return number;
  }
  return value;
}

function validate(input) {
  const errors = [];
  const [header, ...records] = parseCsv(input, errors);
  if (!header) return { errors: [...errors, "行 1: ヘッダーがありません。"], rows: [] };
  const columns = header.cells.map((name) => name.trim());
  for (const name of required) {
    if (!columns.includes(name)) errors.push(`行 ${header.line}: 必須列 ${name} がありません。`);
  }
  if (new Set(columns).size !== columns.length) errors.push(`行 ${header.line}: 列名が重複しています。`);
  for (const name of columns) {
    if (!known.has(name)) errors.push(`行 ${header.line}: 未対応の列 ${name}。`);
  }

  const keys = new Set();
  const rows = records.map(({ line, cells }) => {
    const report = (message) => errors.push(`行 ${line}: ${message}`);
    if (cells.length !== columns.length) report("列数がヘッダーと一致しません。");
    const row = {};
    const specs = {};
    for (const [index, column] of columns.entries()) {
      if (!known.has(column)) continue;
      const value = convert(column, cells[index]?.trim() ?? "", report);
      if (value === null && column !== "status" && required.includes(column)) report(`${column} は必須です。`);
      if (column.startsWith("spec_")) specs[column.slice(5)] = value;
      else row[column] = value;
    }
    row.status ??= "draft";
    if (Object.keys(specs).length) row.business_specs = specs;
    if ("reservation_status" in row) {
      row.reservation_required = row.reservation_status === null ? null : row.reservation_status === "要予約";
    }

    if (row.name && row.address) {
      const key = JSON.stringify([row.name, row.address]);
      if (keys.has(key)) report("name と address の組み合わせがCSV内で重複しています。");
      keys.add(key);
    }
    return { line, row };
  });
  return { errors, rows };
}

async function apply(rows) {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) throw new Error("SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY を設定してください。");
  if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
    throw new Error("--apply はローカル検証用 Supabase に限ります。");
  }
  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const payload = [];
  const errors = [];
  for (const { line, row } of rows) {
    const { data, error } = await client.from("restaurants").select("id,status")
      .eq("name", row.name).eq("address", row.address).limit(2);
    if (error) {
      errors.push(`行 ${line}: 既存店舗の照合に失敗しました。 ${error.message}`);
    } else if (data.length > 1) {
      errors.push(`行 ${line}: name と address に一致する店舗がDB内に複数あります。`);
    } else if (data.length && data[0].status !== row.status) {
      errors.push(`行 ${line}: 既存店舗の公開状態とCSVの status が一致しません。`);
    } else {
      payload.push({ ...row, id: data[0]?.id ?? crypto.randomUUID() });
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  if (!payload.length) return;

  // One request so a database error rolls back the entire batch.
  const { error } = await client.from("restaurants").upsert(payload, { onConflict: "id", defaultToNull: false });
  if (error) throw new Error(`取込に失敗しました（対象行 ${rows.map(({ line }) => line).join(", ")}）。 ${error.message}`);
}

async function main() {
  const args = process.argv.slice(2);
  const files = args.filter((arg) => !arg.startsWith("--"));
  if (files.length !== 1 || args.some((arg) => arg.startsWith("--") && arg !== "--apply" && arg !== "--dry-run") ||
      (args.includes("--apply") && args.includes("--dry-run"))) {
    throw new Error("使用方法: node scripts/import-restaurants.mjs <file.csv> [--dry-run | --apply]");
  }
  const { errors, rows } = validate(await readFile(files[0], "utf8"));
  if (errors.length) throw new Error(errors.join("\n"));
  if (args.includes("--apply")) {
    await apply(rows);
    console.log(`取込完了: ${rows.length} 店`);
  } else {
    console.log(`dry-run 成功: ${rows.length} 店。DBへの書き込みはありません。`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
