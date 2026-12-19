#![cfg(test)]
extern crate std;

use soroban_sdk::{
    Address, Env,
    testutils::Address as _,
    token::{StellarAssetClient, TokenClient},
    vec,
};

use crate::{Error, Split, SplitPayment, SplitPaymentClient};

fn setup<'a>(
    env: &'a Env,
) -> (
    Address,
    Address,
    StellarAssetClient<'a>,
    SplitPaymentClient<'a>,
) {
    let from = Address::generate(env);
    let token_id = env
        .register_stellar_asset_contract_v2(from.clone())
        .address();
    let token = StellarAssetClient::new(env, &token_id);
    let contract_id = env.register(SplitPayment, ());
    let client = SplitPaymentClient::new(env, &contract_id);
    (from, token_id, token, client)
}

#[test]
fn splits_payment_and_assigns_rounding_dust_to_last_recipient() {
    let env = Env::default();
    env.mock_all_auths();
    let (from, token_id, asset, client) = setup(&env);
    let first = Address::generate(&env);
    let last = Address::generate(&env);

    asset.mint(&from, &101);
    client.split_payment(
        &from,
        &token_id,
        &101,
        &vec![
            &env,
            Split {
                recipient: first.clone(),
                bps: 3_333,
            },
            Split {
                recipient: last.clone(),
                bps: 6_667,
            },
        ],
    );

    let token = TokenClient::new(&env, &token_id);
    assert_eq!(token.balance(&first), 33);
    assert_eq!(token.balance(&last), 68);
    assert_eq!(token.balance(&from), 0);
}

#[test]
fn rejects_splits_that_do_not_total_ten_thousand_bps() {
    let env = Env::default();
    env.mock_all_auths();
    let (from, token_id, _, client) = setup(&env);
    let recipient = Address::generate(&env);

    let result = client.try_split_payment(
        &from,
        &token_id,
        &100,
        &vec![
            &env,
            Split {
                recipient,
                bps: 9_999,
            },
        ],
    );

    assert_eq!(result, Err(Ok(Error::InvalidSplits)));
}

#[test]
fn rejects_non_positive_amounts() {
    let env = Env::default();
    env.mock_all_auths();
    let (from, token_id, _, client) = setup(&env);
    let recipient = Address::generate(&env);

    let result = client.try_split_payment(
        &from,
        &token_id,
        &0,
        &vec![
            &env,
            Split {
                recipient,
                bps: 10_000,
            },
        ],
    );

    assert_eq!(result, Err(Ok(Error::InvalidAmount)));
}

#[test]
fn rejects_empty_recipient_list() {
    let env = Env::default();
    env.mock_all_auths();
    let (from, token_id, _, client) = setup(&env);

    let result = client.try_split_payment(&from, &token_id, &100, &vec![&env]);

    assert_eq!(result, Err(Ok(Error::EmptyRecipients)));
}
