-- ============================================================
-- Hot Food Net Banking - PostgreSQL Schema
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    customer_id     VARCHAR(20) UNIQUE NOT NULL,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(150) UNIQUE NOT NULL,
    phone           VARCHAR(15) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'ADMIN', 'SUPPORT')),
    pan_number      VARCHAR(10),
    aadhaar_number  VARCHAR(12),
    date_of_birth   DATE,
    address_line1   VARCHAR(200),
    address_line2   VARCHAR(200),
    city            VARCHAR(80),
    state           VARCHAR(80),
    pincode         VARCHAR(10),
    photo_url       VARCHAR(300),
    credit_score    INT DEFAULT 750,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'LOCKED', 'SUSPENDED', 'PENDING_VERIFICATION')),
    failed_login_attempts INT NOT NULL DEFAULT 0,
    remember_me_token VARCHAR(255),
    reset_token     VARCHAR(255),
    reset_token_expiry TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);

-- ============================================================
-- ACCOUNTS
-- ============================================================
CREATE TABLE accounts (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    account_number  VARCHAR(20) UNIQUE NOT NULL,
    account_type    VARCHAR(20) NOT NULL CHECK (account_type IN ('SAVINGS', 'CURRENT')),
    ifsc            VARCHAR(11) NOT NULL,
    branch_name     VARCHAR(100) NOT NULL,
    balance         NUMERIC(16,2) NOT NULL DEFAULT 0,
    currency        VARCHAR(3) NOT NULL DEFAULT 'INR',
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'FROZEN', 'CLOSED')),
    opened_at       TIMESTAMP NOT NULL DEFAULT now(),
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE INDEX idx_accounts_account_number ON accounts(account_number);

-- ============================================================
-- BENEFICIARIES
-- ============================================================
CREATE TABLE beneficiaries (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    nickname        VARCHAR(80) NOT NULL,
    beneficiary_name VARCHAR(120) NOT NULL,
    account_number  VARCHAR(20) NOT NULL,
    ifsc            VARCHAR(11) NOT NULL,
    bank_name       VARCHAR(100),
    is_favorite     BOOLEAN NOT NULL DEFAULT FALSE,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REMOVED')),
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_beneficiaries_user_id ON beneficiaries(user_id);
CREATE INDEX idx_beneficiaries_favorite ON beneficiaries(user_id, is_favorite);

-- ============================================================
-- TRANSACTIONS
-- ============================================================
CREATE TABLE transactions (
    id              BIGSERIAL PRIMARY KEY,
    txn_ref         VARCHAR(30) UNIQUE NOT NULL,
    account_id      BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    beneficiary_id  BIGINT REFERENCES beneficiaries(id) ON DELETE SET NULL,
    txn_type        VARCHAR(10) NOT NULL CHECK (txn_type IN ('CREDIT', 'DEBIT')),
    protocol        VARCHAR(10) CHECK (protocol IN ('IMPS', 'NEFT', 'RTGS', 'UPI', 'INTERNAL')),
    amount          NUMERIC(16,2) NOT NULL,
    balance_after   NUMERIC(16,2) NOT NULL,
    payee_name      VARCHAR(120),
    merchant        VARCHAR(120),
    category        VARCHAR(50),
    remarks         VARCHAR(255),
    status          VARCHAR(20) NOT NULL DEFAULT 'SUCCESS' CHECK (status IN ('SUCCESS', 'FAILED', 'PENDING')),
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_transactions_account_id ON transactions(account_id);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_transactions_category ON transactions(category);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_txn_type ON transactions(txn_type);

-- ============================================================
-- INVESTMENTS (FD / RD)
-- ============================================================
CREATE TABLE investments (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    investment_type VARCHAR(10) NOT NULL CHECK (investment_type IN ('FD', 'RD')),
    principal_amount NUMERIC(16,2) NOT NULL,
    interest_rate   NUMERIC(5,2) NOT NULL DEFAULT 7.5,
    tenure_months   INT NOT NULL,
    maturity_amount NUMERIC(16,2) NOT NULL,
    interest_earned NUMERIC(16,2) NOT NULL,
    tax_deducted    NUMERIC(16,2) NOT NULL DEFAULT 0,
    start_date      DATE NOT NULL,
    maturity_date   DATE NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MATURED', 'CLOSED')),
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_investments_user_id ON investments(user_id);
CREATE INDEX idx_investments_type ON investments(investment_type);

-- ============================================================
-- LOANS
-- ============================================================
CREATE TABLE loans (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    loan_type       VARCHAR(20) NOT NULL CHECK (loan_type IN ('PERSONAL', 'HOME', 'CAR')),
    principal_amount NUMERIC(16,2) NOT NULL,
    interest_rate   NUMERIC(5,2) NOT NULL,
    tenure_months   INT NOT NULL,
    emi_amount      NUMERIC(16,2) NOT NULL,
    outstanding_balance NUMERIC(16,2) NOT NULL,
    disbursed_date  DATE NOT NULL,
    next_emi_date   DATE,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CLOSED', 'FORECLOSED', 'DEFAULTED')),
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_loans_user_id ON loans(user_id);
CREATE INDEX idx_loans_type ON loans(loan_type);

-- ============================================================
-- CARDS
-- ============================================================
CREATE TABLE cards (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_number_masked VARCHAR(25) NOT NULL,
    card_type       VARCHAR(20) NOT NULL DEFAULT 'VISA',
    card_variant    VARCHAR(30) NOT NULL DEFAULT 'PLATINUM',
    credit_limit    NUMERIC(16,2) NOT NULL DEFAULT 100000,
    outstanding     NUMERIC(16,2) NOT NULL DEFAULT 0,
    minimum_due     NUMERIC(16,2) NOT NULL DEFAULT 0,
    bill_due_date   DATE,
    reward_points   INT NOT NULL DEFAULT 0,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'BLOCKED', 'EXPIRED')),
    expiry_date     DATE,
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_cards_user_id ON cards(user_id);

CREATE TABLE card_transactions (
    id              BIGSERIAL PRIMARY KEY,
    card_id         BIGINT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    merchant        VARCHAR(120) NOT NULL,
    category        VARCHAR(50),
    amount          NUMERIC(16,2) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_card_transactions_card_id ON card_transactions(card_id);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE notifications (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(150) NOT NULL,
    message         VARCHAR(500) NOT NULL,
    type            VARCHAR(30) NOT NULL DEFAULT 'INFO' CHECK (type IN ('INFO', 'TRANSACTION', 'SECURITY', 'PROMOTION', 'BILL_REMINDER')),
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read);

-- ============================================================
-- AUDIT LOGS
-- ============================================================
CREATE TABLE audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(80) NOT NULL,
    entity_name     VARCHAR(80),
    entity_id       VARCHAR(40),
    details         TEXT,
    ip_address      VARCHAR(45),
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- ============================================================
-- LOGIN HISTORY
-- ============================================================
CREATE TABLE login_history (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    email_attempted VARCHAR(150),
    ip_address      VARCHAR(45),
    device_info     VARCHAR(200),
    status          VARCHAR(20) NOT NULL CHECK (status IN ('SUCCESS', 'FAILED')),
    failure_reason  VARCHAR(200),
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_login_history_user_id ON login_history(user_id);
CREATE INDEX idx_login_history_created_at ON login_history(created_at);
