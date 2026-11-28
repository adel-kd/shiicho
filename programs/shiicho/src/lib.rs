use anchor_lang::prelude::*;
use anchor_lang::solana_program::{program::invoke, system_instruction};

declare_id!("2ZcGRUi3EJW1oxs92cMd6gYTnGqD1akd5aZrtzgShtKv");

const POOL_SEED: &[u8] = b"penalty_pool";
const VAULT_SEED: &[u8] = b"vault";

const BONUS_BPS: u64 = 1_000;
const SLASH_BPS: u64 = 2_000;
const BPS_DENOMINATOR: u64 = 10_000;

#[program]
pub mod shiicho {
    use super::*;

    pub fn initialize_pool(ctx: Context<InitializePool>) -> Result<()> {
        let pool = &mut ctx.accounts.penalty_pool;
        pool.bump = ctx.bumps.penalty_pool;

        Ok(())
    }

    pub fn create_kinetic_vault(
        ctx: Context<CreateKineticVault>,
        vault_id: u64,
        amount: u64,
        duration_sec: i64,
        challenge_type: u8,
    ) -> Result<()> {
        require!(amount > 0, ShiichoError::InvalidAmount);
        require!(duration_sec > 0, ShiichoError::InvalidDuration);

        require!(
            (1..=5).contains(&challenge_type),
            ShiichoError::InvalidChallengeType
        );

        let end_timestamp = Clock::get()?
            .unix_timestamp
            .checked_add(duration_sec)
            .ok_or(ShiichoError::MathOverflow)?;

        let vault = &mut ctx.accounts.kinetic_vault;

        vault.owner = ctx.accounts.user.key();
        vault.vault_id = vault_id;
        vault.amount = amount;
        vault.end_timestamp = end_timestamp;
        vault.challenge_type = challenge_type;
        vault.status = VaultStatus::Active;
        vault.telemetry_hash = [0; 32];
        vault.bump = ctx.bumps.kinetic_vault;

        let transfer = system_instruction::transfer(&ctx.accounts.user.key(), &vault.key(), amount);

        invoke(
            &transfer,
            &[
                ctx.accounts.user.to_account_info(),
                vault.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;

        Ok(())
    }

    pub fn settle_kinetic_vault(
        ctx: Context<SettleKineticVault>,
        passed: bool,
        telemetry_hash: [u8; 32],
    ) -> Result<()> {
        let vault_info = ctx.accounts.kinetic_vault.to_account_info();
        let pool_info = ctx.accounts.penalty_pool.to_account_info();
        let user_info = ctx.accounts.user.to_account_info();

        let vault = &mut ctx.accounts.kinetic_vault;

        require!(
            vault.owner == ctx.accounts.user.key(),
            ShiichoError::Unauthorized
        );

        require!(
            vault.status == VaultStatus::Active,
            ShiichoError::VaultNotActive
        );

        let amount = vault.amount;

        if passed {
            // Successful challenge
            vault.telemetry_hash = telemetry_hash;
            vault.status = VaultStatus::Completed;

            let requested_bonus = amount
                .checked_mul(BONUS_BPS)
                .ok_or(ShiichoError::MathOverflow)?
                .checked_div(BPS_DENOMINATOR)
                .ok_or(ShiichoError::MathOverflow)?;

            let rent_floor = Rent::get()?.minimum_balance(PenaltyPool::SPACE);

            let available_pool = pool_info.lamports().saturating_sub(rent_floor);

            let bonus = requested_bonus.min(available_pool);

            amount
                .checked_add(bonus)
                .ok_or(ShiichoError::MathOverflow)?;

            // Return original stake
            transfer_lamports(&vault_info, &user_info, amount)?;

            // Pay bonus from program-owned penalty pool
            if bonus > 0 {
                transfer_lamports(&pool_info, &user_info, bonus)?;
            }
        } else {
            // Failed challenge
            vault.telemetry_hash = [0; 32];
            vault.status = VaultStatus::Slashed;

            let slashed = amount
                .checked_mul(SLASH_BPS)
                .ok_or(ShiichoError::MathOverflow)?
                .checked_div(BPS_DENOMINATOR)
                .ok_or(ShiichoError::MathOverflow)?;

            let returned = amount
                .checked_sub(slashed)
                .ok_or(ShiichoError::MathOverflow)?;

            // Transfer penalty into pool
            if slashed > 0 {
                transfer_lamports(&vault_info, &pool_info, slashed)?;
            }

            // Return remaining stake
            transfer_lamports(&vault_info, &user_info, returned)?;
        }

        Ok(())
    }
}

// Transfer lamports between program-controlled accounts
fn transfer_lamports<'info>(
    from: &AccountInfo<'info>,
    to: &AccountInfo<'info>,
    amount: u64,
) -> Result<()> {
    if amount == 0 {
        return Ok(());
    }

    let from_balance = from.lamports();
    let to_balance = to.lamports();

    let next_from = from_balance
        .checked_sub(amount)
        .ok_or(ShiichoError::InsufficientFunds)?;

    let next_to = to_balance
        .checked_add(amount)
        .ok_or(ShiichoError::MathOverflow)?;

    **from.try_borrow_mut_lamports()? = next_from;
    **to.try_borrow_mut_lamports()? = next_to;

    Ok(())
}

// Initialize penalty pool
#[derive(Accounts)]
pub struct InitializePool<'info> {
    #[account(
        init,
        payer = payer,
        space = PenaltyPool::SPACE,
        seeds = [POOL_SEED],
        bump
    )]
    pub penalty_pool: Account<'info, PenaltyPool>,

    #[account(mut)]
    pub payer: Signer<'info>,

    pub system_program: Program<'info, System>,
}

// Create kinetic vault
#[derive(Accounts)]
#[instruction(vault_id: u64)]
pub struct CreateKineticVault<'info> {
    #[account(
        init,
        payer = user,
        space = KineticVault::SPACE,
        seeds = [
            VAULT_SEED,
            user.key().as_ref(),
            &vault_id.to_le_bytes()
        ],
        bump
    )]
    pub kinetic_vault: Account<'info, KineticVault>,

    #[account(mut)]
    pub user: Signer<'info>,

    pub system_program: Program<'info, System>,
}

// Settle kinetic vault
#[derive(Accounts)]
pub struct SettleKineticVault<'info> {
    #[account(
        mut,
        seeds = [
            VAULT_SEED,
            user.key().as_ref(),
            &kinetic_vault.vault_id.to_le_bytes()
        ],
        bump = kinetic_vault.bump,
        constraint = kinetic_vault.owner == user.key()
            @ ShiichoError::Unauthorized
    )]
    pub kinetic_vault: Account<'info, KineticVault>,

    #[account(
        mut,
        seeds = [POOL_SEED],
        bump = penalty_pool.bump
    )]
    pub penalty_pool: Account<'info, PenaltyPool>,

    #[account(mut)]
    pub user: Signer<'info>,

    pub system_program: Program<'info, System>,
}

// Penalty pool account
#[account]
pub struct PenaltyPool {
    pub bump: u8,
}

impl PenaltyPool {
    pub const SPACE: usize = 8 + 1;
}

// Kinetic vault account
#[account]
pub struct KineticVault {
    pub owner: Pubkey,
    pub vault_id: u64,
    pub amount: u64,
    pub end_timestamp: i64,
    pub challenge_type: u8,
    pub status: VaultStatus,
    pub telemetry_hash: [u8; 32],
    pub bump: u8,
}

impl KineticVault {
    pub const SPACE: usize = 8 + 32 + 8 + 8 + 8 + 1 + 1 + 32 + 1;
}

// Vault status
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum VaultStatus {
    Active,
    Completed,
    Slashed,
}

// Custom errors
#[error_code]
pub enum ShiichoError {
    #[msg("Amount must be greater than zero")]
    InvalidAmount,

    #[msg("Duration must be greater than zero")]
    InvalidDuration,

    #[msg("Challenge type must be between 1 and 5")]
    InvalidChallengeType,

    #[msg("Vault is not active")]
    VaultNotActive,

    #[msg("Signer is not authorized to settle this vault")]
    Unauthorized,

    #[msg("Arithmetic overflow")]
    MathOverflow,

    #[msg("Account has insufficient lamports")]
    InsufficientFunds,
}
