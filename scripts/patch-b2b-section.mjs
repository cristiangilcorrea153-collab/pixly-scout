import fs from "node:fs";

const file = "app/lead-intelligence.tsx";
let source = fs.readFileSync(file, "utf8");

if (!source.includes('from "@/components/b2b-prospecting"')) {
  source = source.replace(
    'import { Textarea } from "@/components/ui/textarea";\n',
    'import { Textarea } from "@/components/ui/textarea";\nimport B2BProspecting from "@/components/b2b-prospecting";\n',
  );
}

if (!source.includes("<B2BProspecting prospects={items} />")) {
  const marker = '<section className="mx-auto max-w-[1600px] px-4 py-5 lg:px-7">';
  if (!source.includes(marker)) throw new Error("No se encontró la sección principal de Scout para insertar B2B.");
  source = source.replace(marker, `${marker}\n        <B2BProspecting prospects={items} />`);
}

fs.writeFileSync(file, source);
console.log("Pixly Scout: B2B section patch applied");
