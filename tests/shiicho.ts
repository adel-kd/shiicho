import * as anchor from "@coral-xyz/anchor";
import { assert } from "chai";
import { Shiicho } from "../target/types/shiicho";

describe("shiicho", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.Shiicho as anchor.Program<Shiicho>;
  const user = provider.wallet;
  const [pool] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("penalty_pool")],
    program.programId,
  );

  it("initializes the global penalty pool", async () => {
    await program.methods
      .initializePool()
      .accounts({ penaltyPool: pool, payer: user.publicKey })
      .rpc();
    const account = await program.account.penaltyPool.fetch(pool);
    assert.equal(account.bump, anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("penalty_pool")], program.programId,
    )[1]);
  });

  it("returns principal and a 10% pool-funded yield bonus to a finisher", async () => {
    const vaultId = new anchor.BN(1);
    const amount = new anchor.BN(1_000_000_000);
    const [vault] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), user.publicKey.toBuffer(), vaultId.toArrayLike(Buffer, "le", 8)],
      program.programId,
    );
    // Seed the pool by slashing a separate failed vault.
    const seedId = new anchor.BN(10);
    const seedAmount = new anchor.BN(1_000_000_000);
    const [seedVault] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), user.publicKey.toBuffer(), seedId.toArrayLike(Buffer, "le", 8)],
      program.programId,
    );
    await program.methods.createKineticVault(seedId, seedAmount, new anchor.BN(60), 1)
      .accounts({ kineticVault: seedVault, user: user.publicKey }).rpc();
    await program.methods.settleKineticVault(false, Array(32).fill(0))
      .accounts({ kineticVault: seedVault, penaltyPool: pool, user: user.publicKey }).rpc();

    await program.methods.createKineticVault(vaultId, amount, new anchor.BN(60), 2)
      .accounts({ kineticVault: vault, user: user.publicKey }).rpc();
    const poolBefore = await provider.connection.getBalance(pool);
    await program.methods.settleKineticVault(true, Array.from({ length: 32 }, (_, i) => i + 1))
      .accounts({ kineticVault: vault, penaltyPool: pool, user: user.publicKey }).rpc();
    const poolAfter = await provider.connection.getBalance(pool);
    const state = await program.account.kineticVault.fetch(vault);
    assert.equal("completed" in state.status, true);
    assert.deepEqual(state.telemetryHash, Array.from({ length: 32 }, (_, i) => i + 1));
    assert.equal(poolBefore - poolAfter, 100_000_000);
  });

  it("slashed 20% into the pool and returns the remaining 80%", async () => {
    const vaultId = new anchor.BN(2);
    const amount = new anchor.BN(500_000_000);
    const [vault] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), user.publicKey.toBuffer(), vaultId.toArrayLike(Buffer, "le", 8)],
      program.programId,
    );
    const poolBefore = await provider.connection.getBalance(pool);
    await program.methods.createKineticVault(vaultId, amount, new anchor.BN(60), 3)
      .accounts({ kineticVault: vault, user: user.publicKey }).rpc();
    await program.methods.settleKineticVault(false, Array(32).fill(0))
      .accounts({ kineticVault: vault, penaltyPool: pool, user: user.publicKey }).rpc();
    const poolAfter = await provider.connection.getBalance(pool);
    const state = await program.account.kineticVault.fetch(vault);
    assert.equal("slashed" in state.status, true);
    assert.equal(poolAfter - poolBefore, 100_000_000);
  });
});
