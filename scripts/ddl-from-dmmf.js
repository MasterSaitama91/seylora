/**
 * Local sandbox helper: emits MySQL DDL from the Prisma schema using the DMMF,
 * mirroring Prisma's MySQL migration conventions closely enough for local tests.
 * Production uses `prisma migrate diff --from-empty --to-schema ... --script` (see RUNBOOK.md).
 */
const { getDMMF } = require("@prisma/internals");
const fs = require("fs");

const schema = fs.readFileSync("prisma/schema.prisma", "utf8");

function colType(f, enums) {
  if (f.kind === "enum") return `ENUM(${enums[f.type].map((v) => `'${v}'`).join(", ")})`;
  const nt = f.nativeType;
  if (nt) {
    const [name, args] = nt;
    if (name === "Text") return "TEXT";
    if (name === "LongText") return "LONGTEXT";
    if (name === "VarChar") return `VARCHAR(${args[0]})`;
    if (name === "Decimal") return `DECIMAL(${args[0]}, ${args[1]})`;
  }
  switch (f.type) {
    case "String": return "VARCHAR(191)";
    case "Int": return "INTEGER";
    case "BigInt": return "BIGINT";
    case "Float": return "DOUBLE";
    case "Decimal": return "DECIMAL(65, 30)";
    case "Boolean": return "BOOLEAN";
    case "DateTime": return "DATETIME(3)";
    case "Json": return "JSON";
    case "Bytes": return "LONGBLOB";
    default: throw new Error(`Unknown type ${f.type}`);
  }
}

function defaultSql(f) {
  if (!f.hasDefaultValue || f.default === undefined) return "";
  const d = f.default;
  if (typeof d === "object" && d.name) {
    if (d.name === "now") return " DEFAULT CURRENT_TIMESTAMP(3)";
    return ""; // cuid/uuid/autoincrement handled elsewhere
  }
  if (typeof d === "string") return f.kind === "enum" ? ` DEFAULT '${d}'` : ` DEFAULT '${d.replace(/'/g, "''")}'`;
  if (typeof d === "boolean") return ` DEFAULT ${d ? "true" : "false"}`;
  return ` DEFAULT ${d}`;
}

// @@index([...]) is not in DMMF; parse it from the schema text per model.
function parseIndexes(modelName) {
  const m = new RegExp(`model ${modelName} \\{([\\s\\S]*?)\\n\\}`, "m").exec(schema);
  if (!m) return [];
  return [...m[1].matchAll(/@@index\(\[([^\]]+)\]/g)].map((x) => x[1].split(",").map((s) => s.trim()));
}

(async () => {
  const d = await getDMMF({ datamodel: schema });
  const enums = Object.fromEntries(d.datamodel.enums.map((e) => [e.name, e.values.map((v) => v.name)]));
  const out = [];
  const fks = [];
  for (const m of d.datamodel.models) {
    const table = m.dbName ?? m.name;
    const cols = [];
    for (const f of m.fields) {
      if (f.kind === "object") {
        if (f.relationFromFields?.length) {
          const target = d.datamodel.models.find((x) => x.name === f.type);
          const onDelete = f.relationOnDelete ?? (f.isRequired ? "Restrict" : "SetNull");
          fks.push(`ALTER TABLE \`${table}\` ADD CONSTRAINT \`${table}_${f.relationFromFields[0]}_fkey\` FOREIGN KEY (${f.relationFromFields.map((c) => `\`${c}\``).join(", ")}) REFERENCES \`${target.dbName ?? target.name}\`(${f.relationToFields.map((c) => `\`${c}\``).join(", ")}) ON DELETE ${onDelete.toUpperCase().replace("SETNULL", "SET NULL").replace("NOACTION", "NO ACTION")} ON UPDATE CASCADE;`);
        }
        continue;
      }
      let line = `\`${f.name}\` ${colType(f, enums)}`;
      if (f.isRequired || f.isId) line += " NOT NULL";
      else line += " NULL";
      if (f.hasDefaultValue && typeof f.default === "object" && f.default.name === "autoincrement") line += " AUTO_INCREMENT";
      line += defaultSql(f);
      cols.push(line);
    }
    const ids = m.fields.filter((f) => f.isId).map((f) => f.name);
    const pk = m.primaryKey ? m.primaryKey.fields : ids;
    if (pk.length) cols.push(`PRIMARY KEY (${pk.map((c) => `\`${c}\``).join(", ")})`);
    for (const f of m.fields) if (f.isUnique) cols.push(`UNIQUE INDEX \`${table}_${f.name}_key\`(\`${f.name}\`)`);
    for (const u of m.uniqueIndexes) cols.push(`UNIQUE INDEX \`${table}_${u.fields.join("_")}_key\`(${u.fields.map((c) => `\`${c}\``).join(", ")})`);
    for (const ix of parseIndexes(m.name)) cols.push(`INDEX \`${table}_${ix.join("_")}_idx\`(${ix.map((c) => `\`${c}\``).join(", ")})`);
    out.push(`CREATE TABLE \`${table}\` (\n    ${cols.join(",\n    ")}\n) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n`);
  }
  process.stdout.write(out.join("\n") + "\n" + fks.join("\n") + "\n");
})();
