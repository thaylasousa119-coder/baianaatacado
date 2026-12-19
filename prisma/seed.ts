/**
 * Dados iniciais: categorias e configurações padrão.
 * Não cria produtos nem clientes: nada fictício entra como se fosse real.
 * Para um catálogo de demonstração em ambiente de teste: SEED_DEMO=1 npm run db:seed
 */
import { PrismaClient, type Department } from "@prisma/client";
import { normalize } from "../src/lib/text";
import { bibliotecaCores } from "./cores";
import { cabosKaidi, capasVeludo, fotosCapasVeludo, carregadorHmaston, caseSiliconeIphone, capaMagneticaS26, caseCouroEllef, caboHrebos240w, caseIpClear, kitCarregadorGold, kitCarregadorHmaston, foneP2Saquinho, carregadorUniversalNotebook, frontaisSemPreco, frontalS22Original, carcacasTampasIphone, fonteEskiloUrban, caboEskiloPowerFlow, caseMetalInducao, catalogoInicial, peliculas3d, peliculas3dOutrasMarcas, peliculas3dSamsung, peliculasCeramica } from "./catalogo-inicial";

const db = new PrismaClient();
const slug = (s: string) => normalize(s).replace(/\s+/g, "-");

type Tree = [string, string[]?][];

const TREE: Record<Department, Tree> = {
  ACESSORIOS: [
    ["Capas e cases premium", ["Cases iPhone", "Cases Samsung", "Cases outras marcas"]],
    ["Cases para MacBook"],
    ["Cases para iPad e tablets"],
    ["Películas", ["Película 3D", "Película cerâmica", "Película hidrogel", "Película de câmera"]],
    ["Fontes e carregadores"],
    ["Cabos"],
    ["Adaptadores"],
    ["Power banks"],
    ["Fones de ouvido"],
    ["Smartwatches e pulseiras"],
    ["Suportes"],
    ["Acessórios automotivos"],
    ["Acessórios diversos"],
  ],
  PECAS: [
    ["Telas e displays"],
    ["Baterias"],
    ["Conectores de carga"],
    ["Flex"],
    ["Câmeras e lentes"],
    ["Carcaças e tampas traseiras"],
    ["Vidros"],
    ["Sensores"],
    ["Alto-falantes e microfones"],
    ["Componentes diversos"],
    ["Ferramentas", ["Ferramentas de abertura", "Chaves", "Insumos de bancada"]],
    ["Maquinários", ["Separadoras", "Laminadoras", "Máquinas a laser", "Estações de solda", "Estações de retrabalho", "Microscópios"]],
  ],
};

async function main() {
  for (const dept of Object.keys(TREE) as Department[]) {
    let order = 0;
    for (const [name, children] of TREE[dept]) {
      const parent = await db.category.upsert({
        where: { slug: slug(name) },
        create: { name, slug: slug(name), department: dept, sortOrder: order++ },
        update: {},
      });
      let co = 0;
      for (const child of children ?? []) {
        await db.category.upsert({
          where: { slug: slug(child) },
          create: { name: child, slug: slug(child), department: dept, parentId: parent.id, sortOrder: co++ },
          update: {},
        });
      }
    }
  }
  console.log("Categorias prontas.");
  await catalogoInicial(db);
  await cabosKaidi(db);
  await peliculas3d(db);
  await peliculas3dSamsung(db);
  await peliculas3dOutrasMarcas(db);
  await peliculasCeramica(db);
  await bibliotecaCores(db);
  await capasVeludo(db);
  await fotosCapasVeludo(db);
  await carregadorHmaston(db);
  await caseSiliconeIphone(db);
  await capaMagneticaS26(db);
  await caseCouroEllef(db);
  await caboHrebos240w(db);
  await caseIpClear(db);
  await kitCarregadorGold(db);
  await kitCarregadorHmaston(db);
  await foneP2Saquinho(db);
  await carregadorUniversalNotebook(db);
  await frontaisSemPreco(db);
  await frontalS22Original(db);
  await carcacasTampasIphone(db);
  await fonteEskiloUrban(db);
  await caboEskiloPowerFlow(db);
  await caseMetalInducao(db);

  if (process.env.SEED_DEMO === "1") {
    if (process.env.NODE_ENV === "production") throw new Error("Demonstração não pode ser criada em produção.");
    await import("./seed-demo").then((m) => m.seedDemo(db));
  }
}

main().finally(() => db.$disconnect());
