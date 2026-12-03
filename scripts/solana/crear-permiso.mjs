// Crea el permiso de compras de demostración en Solana devnet (dinero de prueba) y escribe sus
// direcciones públicas en src/data/cadena.json.
//
// Uso:  node scripts/solana/crear-permiso.mjs <carpeta-de-claves> [depósito en pesos]
//
//   <carpeta-de-claves> debe estar FUERA del repositorio. Ahí tiene que existir familia.json (la
//   billetera de prueba de la familia, con SOL de devnet: https://faucet.solana.com). El script crea
//   agente.json si no existe: es la clave que firma los pagos y va en AGENTE_SOLANA_CLAVE del servidor.
//
// Qué hace:
//   1. Le pasa 0,03 SOL al agente, para pagar las comisiones de la red.
//   2. Crea el permiso con el programa remedio_seguro: 3 tiendas, los 5 productos de la revisión,
//      máximo 60.000 pesos por compra, 2.000.000 pesos por hora (compartido), y el depósito pedido.
//   3. Escribe src/data/cadena.json con las direcciones públicas. Nunca escribe una clave en el repo.
//
// En la cadena no va ningún dato personal: montos, direcciones y hashes de productos.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import anchor from '@anchor-lang/core';

const { AnchorProvider, BN, Program, Wallet, web3 } = anchor;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RPC = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const LAMPORTS_PER_PESO = 1000;
const PER_PURCHASE_CAP = 60_000;
// El permiso de demostración lo comparten todos los que prueban el sitio (por ejemplo, varios jurados en
// la misma hora): su presupuesto por hora es amplio para que la demo no se trabe. En la versión real,
// cada familia tiene su propio permiso con su propio presupuesto.
const PERIOD_BUDGET = 2_000_000;
const PERIOD_SECONDS = 3600;

const keysDir = process.argv[2];
const deposit = Number(process.argv[3] ?? 1_000_000);
if (!keysDir) {
  console.error('Uso: node scripts/solana/crear-permiso.mjs <carpeta-de-claves> [depósito en pesos]');
  process.exit(1);
}
if (path.resolve(keysDir).startsWith(ROOT)) {
  console.error('La carpeta de claves debe estar fuera del repositorio.');
  process.exit(1);
}

function loadKeypair(file) {
  return web3.Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(file, 'utf8'))));
}

const family = loadKeypair(path.join(keysDir, 'familia.json'));
const agentFile = path.join(keysDir, 'agente.json');
if (!fs.existsSync(agentFile)) fs.writeFileSync(agentFile, JSON.stringify([...web3.Keypair.generate().secretKey]), { mode: 0o600 });
const agent = loadKeypair(agentFile);

const idl = JSON.parse(fs.readFileSync(path.join(ROOT, 'api/_cadena/remedio_seguro.json'), 'utf8'));
const precios = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/precios.json'), 'utf8'));
const connection = new web3.Connection(RPC, 'confirmed');
const program = new Program(idl, new AnchorProvider(connection, new Wallet(family), { commitment: 'confirmed' }));

const balance = await connection.getBalance(family.publicKey);
const needed = deposit * LAMPORTS_PER_PESO + 0.06 * web3.LAMPORTS_PER_SOL;
console.log(`Familia: ${family.publicKey.toBase58()} · saldo ${balance / web3.LAMPORTS_PER_SOL} SOL`);
if (balance < needed) {
  console.error(`Falta saldo: se necesitan ${needed / web3.LAMPORTS_PER_SOL} SOL. Pida SOL de devnet en https://faucet.solana.com.`);
  process.exit(1);
}

// 1. Comisiones del agente.
const fee = new web3.Transaction().add(
  web3.SystemProgram.transfer({ fromPubkey: family.publicKey, toPubkey: agent.publicKey, lamports: 0.03 * web3.LAMPORTS_PER_SOL }),
);
await web3.sendAndConfirmTransaction(connection, fee, [family]);
console.log(`Agente: ${agent.publicKey.toBase58()} · 0,03 SOL para comisiones`);

// 2. El permiso. Cada tienda recibe una dirección de prueba nueva: en la versión real, la de la tienda.
const stores = Object.fromEntries(Object.keys(precios.stores).map((id) => [id, web3.Keypair.generate().publicKey.toBase58()]));
const products = precios.products.map((product) => [...createHash('sha256').update(product.id, 'utf8').digest()]);
const seed = new BN(Date.now());
const [policy] = web3.PublicKey.findProgramAddressSync(
  [Buffer.from('policy'), family.publicKey.toBuffer(), seed.toArrayLike(Buffer, 'le', 8)],
  program.programId,
);
const signature = await program.methods
  .createPolicy(
    seed,
    agent.publicKey,
    new BN(PER_PURCHASE_CAP),
    new BN(PERIOD_BUDGET),
    new BN(PERIOD_SECONDS),
    Object.values(stores).map((key) => new web3.PublicKey(key)),
    products,
    new BN(deposit),
  )
  .accountsPartial({ family: family.publicKey, policy })
  .rpc({ commitment: 'confirmed' });
console.log(`Permiso: ${policy.toBase58()}`);
console.log(`Transacción: https://explorer.solana.com/tx/${signature}?cluster=devnet`);

// 3. Direcciones públicas para la app.
const config = {
  cluster: 'devnet',
  programId: program.programId.toBase58(),
  policy: policy.toBase58(),
  agent: agent.publicKey.toBase58(),
  family: family.publicKey.toBase58(),
  stores,
  perPurchaseCap: PER_PURCHASE_CAP,
  periodBudget: PERIOD_BUDGET,
  periodSeconds: PERIOD_SECONDS,
  createdAt: new Date().toISOString(),
  createTx: signature,
  pesosPerSol: web3.LAMPORTS_PER_SOL / LAMPORTS_PER_PESO,
  note: 'Direcciones públicas del permiso de demostración en Solana devnet. Las escribe scripts/solana/crear-permiso.mjs. Aquí nunca va una clave.',
};
fs.writeFileSync(path.join(ROOT, 'src/data/cadena.json'), `${JSON.stringify(config, null, 2)}\n`);
console.log('Listo: src/data/cadena.json. Ponga el contenido de agente.json en AGENTE_SOLANA_CLAVE (servidor).');
