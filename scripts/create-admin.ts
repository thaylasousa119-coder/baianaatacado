/**
 * Cria uma conta da equipe pelo terminal do servidor. Não existe senha fixa no código.
 * Uso:  npm run admin:create
 * A primeira conta deve ser MASTER. Também serve para recuperar o acesso de um CEO
 * (redefine a senha e desliga o 2FA) — só quem tem acesso ao servidor consegue.
 */
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import bcrypt from "bcryptjs";
import { PrismaClient, type StaffRole } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const rl = createInterface({ input: stdin, output: stdout });
  const name = (process.env.ADMIN_NAME ?? (await rl.question("Nome: "))).trim();
  const email = (process.env.ADMIN_EMAIL ?? (await rl.question("E-mail: "))).trim().toLowerCase();
  const role = (process.env.ADMIN_ROLE ?? (await rl.question("Papel (MASTER, MANAGER, SELLER): "))).trim().toUpperCase() as StaffRole;
  const password = process.env.ADMIN_PASSWORD ?? (await rl.question("Senha (mín. 10 caracteres): "));
  rl.close();
  if (!["MASTER", "MANAGER", "SELLER"].includes(role)) throw new Error("Papel inválido.");
  if (password.length < 10) throw new Error("Senha curta demais.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("E-mail inválido.");
  const hash = await bcrypt.hash(password, 12);
  const u = await db.staffUser.upsert({
    where: { email },
    create: { name, email, role, passwordHash: hash },
    update: { name, role, passwordHash: hash, totpEnabled: false, totpSecret: null, failedLogins: 0, lockedUntil: null, active: true },
  });
  await db.session.updateMany({ where: { staffId: u.id, revokedAt: null }, data: { revokedAt: new Date() } });
  console.log(`Conta pronta: ${u.name} <${u.email}> — ${u.role}. Ative o 2FA no primeiro acesso em /painel/seguranca.`);
}

main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => db.$disconnect());
