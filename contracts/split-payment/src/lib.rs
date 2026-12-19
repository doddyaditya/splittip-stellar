#![no_std]

use soroban_sdk::{
    Address, Env, Vec, contract, contracterror, contractimpl, contracttype,
    token::Client as TokenClient,
};

const BPS_DENOMINATOR: i128 = 10_000;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Split {
    pub recipient: Address,
    pub bps: u32,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    InvalidAmount = 1,
    EmptyRecipients = 2,
    InvalidSplits = 3,
}

#[contract]
pub struct SplitPayment;

#[contractimpl]
impl SplitPayment {
    pub fn split_payment(
        env: Env,
        from: Address,
        token: Address,
        amount: i128,
        splits: Vec<Split>,
    ) -> Result<(), Error> {
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        if splits.is_empty() {
            return Err(Error::EmptyRecipients);
        }

        let mut total_bps = 0_u64;
        for split in splits.iter() {
            if split.bps == 0 {
                return Err(Error::InvalidSplits);
            }
            total_bps = total_bps
                .checked_add(u64::from(split.bps))
                .ok_or(Error::InvalidSplits)?;
        }
        if total_bps != BPS_DENOMINATOR as u64 {
            return Err(Error::InvalidSplits);
        }

        from.require_auth();
        let token_client = TokenClient::new(&env, &token);
        let last_index = splits.len() - 1;
        let whole_units = amount / BPS_DENOMINATOR;
        let remainder = amount % BPS_DENOMINATOR;
        let mut distributed = 0_i128;

        for index in 0..splits.len() {
            let split = splits.get(index).unwrap();
            let share = if index == last_index {
                // Give all fractional-division dust to the final recipient.
                amount - distributed
            } else {
                // This quotient/remainder form avoids overflowing amount * bps.
                whole_units * i128::from(split.bps)
                    + (remainder * i128::from(split.bps)) / BPS_DENOMINATOR
            };
            distributed += share;
            token_client.transfer(&from, &split.recipient, &share);
        }

        Ok(())
    }
}

#[cfg(test)]
mod test;
