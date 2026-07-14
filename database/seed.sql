-- ============================================================
-- Hot Food Net Banking - Mock Data Generator
-- Demo accounts + 500 users / accounts / 1000 beneficiaries /
-- 5000 transactions / 500 FD / 500 RD / 100 loans / cards / notifications
-- ============================================================

-- ---------- Demo accounts (fixed, known credentials) ----------
-- Password for all demo users: Password@123
INSERT INTO users (customer_id, full_name, email, phone, password_hash, role, pan_number, aadhaar_number,
                    date_of_birth, address_line1, city, state, pincode, credit_score, status)
VALUES
 ('CUST0000001', 'Arjun Mehta',   'customer@hotfood.com', '9800000001', crypt('Password@123', gen_salt('bf', 10)), 'CUSTOMER', 'ABCDE1234F', '123456789012', '1990-05-14', '221 MG Road', 'Bengaluru', 'Karnataka', '560001', 782, 'ACTIVE'),
 ('CUST0000002', 'System Admin',  'admin@hotfood.com',    '9800000002', crypt('Password@123', gen_salt('bf', 10)), 'ADMIN',    'ABCDE5678F', '123456789013', '1988-02-20', 'HQ Tower',   'Mumbai',    'Maharashtra', '400001', 800, 'ACTIVE'),
 ('CUST0000003', 'Support Agent', 'support@hotfood.com',  '9800000003', crypt('Password@123', gen_salt('bf', 10)), 'SUPPORT',  'ABCDE9012F', '123456789014', '1992-11-02', 'Support Wing','Pune',      'Maharashtra', '411001', 760, 'ACTIVE');

-- ---------- Bulk customers ----------
DO $$
DECLARE
    first_names TEXT[] := ARRAY['Aarav','Vivaan','Aditya','Vihaan','Arjun','Sai','Reyansh','Krishna','Ishaan','Rohan',
                                 'Ananya','Diya','Saanvi','Aadhya','Kiara','Myra','Anika','Navya','Riya','Isha',
                                 'Rahul','Amit','Suresh','Priya','Neha','Pooja','Kavya','Meera','Sanjay','Vikram'];
    last_names  TEXT[] := ARRAY['Sharma','Verma','Gupta','Mehta','Patel','Reddy','Nair','Iyer','Singh','Kumar',
                                 'Rao','Joshi','Malhotra','Chopra','Kapoor','Bansal','Agarwal','Desai','Pillai','Bhatt'];
    cities TEXT[] := ARRAY['Mumbai','Delhi','Bengaluru','Hyderabad','Chennai','Kolkata','Pune','Ahmedabad','Jaipur','Lucknow'];
    states TEXT[] := ARRAY['Maharashtra','Delhi','Karnataka','Telangana','Tamil Nadu','West Bengal','Maharashtra','Gujarat','Rajasthan','Uttar Pradesh'];
    v_hash TEXT := crypt('Password@123', gen_salt('bf', 10));
    i INT;
    fname TEXT;
    lname TEXT;
    idx INT;
BEGIN
    FOR i IN 4..503 LOOP
        idx := (random()*29)::INT + 1;
        fname := first_names[idx];
        lname := last_names[(random()*19)::INT + 1];
        INSERT INTO users (customer_id, full_name, email, phone, password_hash, role, pan_number, aadhaar_number,
                            date_of_birth, address_line1, city, state, pincode, credit_score, status, created_at)
        VALUES (
            'CUST' || LPAD(i::TEXT, 7, '0'),
            fname || ' ' || lname,
            lower(fname) || '.' || lower(lname) || i || '@mailbank.test',
            '98' || LPAD((10000000 + (random()*89999999)::BIGINT)::TEXT, 8, '0'),
            v_hash,
            'CUSTOMER',
            upper(substr(md5(random()::text),1,5)) || (1000+(random()*8999)::INT) || 'F',
            (100000000000 + (random()*899999999999)::BIGINT)::TEXT,
            (date '1970-01-01' + (random()*18000)::INT),
            (10 + (random()*990)::INT) || ' ' || lname || ' Street',
            cities[(random()*9)::INT + 1],
            states[(random()*9)::INT + 1],
            LPAD((100000 + (random()*899999)::INT)::TEXT, 6, '0'),
            600 + (random()*250)::INT,
            'ACTIVE',
            now() - (random()*730 || ' days')::interval
        );
    END LOOP;
END $$;

-- ---------- Accounts (1-2 per user) ----------
DO $$
DECLARE
    u RECORD;
    acct_type TEXT;
    branches TEXT[] := ARRAY['MG Road Branch','Andheri Branch','Koramangala Branch','Banjara Hills Branch','Salt Lake Branch'];
BEGIN
    FOR u IN SELECT id FROM users ORDER BY id LOOP
        INSERT INTO accounts (user_id, account_number, account_type, ifsc, branch_name, balance, opened_at)
        VALUES (
            u.id,
            'HFB' || LPAD(u.id::TEXT, 6, '0') || '01',
            'SAVINGS',
            'HFBK000' || LPAD(((u.id % 5)+1)::TEXT, 3, '0'),
            branches[((u.id % 5)+1)],
            5000 + (random()*495000)::NUMERIC(16,2),
            now() - (random()*1000 || ' days')::interval
        );
        IF random() < 0.35 THEN
            INSERT INTO accounts (user_id, account_number, account_type, ifsc, branch_name, balance, opened_at)
            VALUES (
                u.id,
                'HFB' || LPAD(u.id::TEXT, 6, '0') || '02',
                'CURRENT',
                'HFBK000' || LPAD(((u.id % 5)+1)::TEXT, 3, '0'),
                branches[((u.id % 5)+1)],
                10000 + (random()*990000)::NUMERIC(16,2),
                now() - (random()*800 || ' days')::interval
            );
        END IF;
    END LOOP;
END $$;

-- ---------- Beneficiaries (~1000) ----------
DO $$
DECLARE
    banks TEXT[] := ARRAY['HDFC Bank','ICICI Bank','State Bank of India','Axis Bank','Kotak Mahindra','Punjab National Bank','Yes Bank','IDFC First'];
    names TEXT[] := ARRAY['Rakesh Kumar','Sunita Rao','Manoj Tiwari','Deepa Nair','Farhan Ali','Gita Menon','Vikas Chawla','Sneha Pillai','Tarun Bhatia','Anjali Shetty'];
    user_ids BIGINT[];
    i INT;
    uid BIGINT;
BEGIN
    SELECT array_agg(id) INTO user_ids FROM users WHERE role = 'CUSTOMER';
    FOR i IN 1..1000 LOOP
        uid := user_ids[(random()*(array_length(user_ids,1)-1))::INT + 1];
        INSERT INTO beneficiaries (user_id, nickname, beneficiary_name, account_number, ifsc, bank_name, is_favorite, created_at)
        VALUES (
            uid,
            names[(random()*9)::INT + 1] || ' ' || i,
            names[(random()*9)::INT + 1],
            LPAD((random()*9999999999999999)::BIGINT::TEXT, 16, '0'),
            upper(substr(md5(random()::text),1,4)) || '0' || LPAD((random()*999999)::INT::TEXT,6,'0'),
            banks[(random()*7)::INT + 1],
            random() < 0.2,
            now() - (random()*600 || ' days')::interval
        );
    END LOOP;
END $$;

-- ---------- Transactions (~5000) ----------
DO $$
DECLARE
    merchants TEXT[] := ARRAY['Amazon','Flipkart','Swiggy','Zomato','Uber','Ola','BigBasket','Netflix','Spotify','IRCTC',
                               'Reliance Digital','Myntra','BookMyShow','Airtel','Jio','Electricity Board','LIC Premium',
                               'Zerodha','Starbucks','Local ATM'];
    categories TEXT[] := ARRAY['Shopping','Food & Dining','Travel','Entertainment','Utilities','Groceries','Investment','Insurance','Transfer','Cash Withdrawal'];
    protocols TEXT[] := ARRAY['IMPS','NEFT','RTGS','UPI'];
    statuses TEXT[] := ARRAY['SUCCESS','SUCCESS','SUCCESS','SUCCESS','SUCCESS','SUCCESS','SUCCESS','SUCCESS','SUCCESS','FAILED'];
    acct RECORD;
    acct_ids BIGINT[];
    i INT;
    aid BIGINT;
    cur_balance NUMERIC(16,2);
    txn_type TEXT;
    amt NUMERIC(16,2);
    m_idx INT;
BEGIN
    SELECT array_agg(id) INTO acct_ids FROM accounts;
    FOR i IN 1..5000 LOOP
        aid := acct_ids[(random()*(array_length(acct_ids,1)-1))::INT + 1];
        SELECT balance INTO cur_balance FROM accounts WHERE id = aid;
        txn_type := CASE WHEN random() < 0.55 THEN 'DEBIT' ELSE 'CREDIT' END;
        amt := (50 + random()*49950)::NUMERIC(16,2);
        m_idx := (random()*19)::INT + 1;
        IF txn_type = 'DEBIT' THEN
            cur_balance := cur_balance - amt;
        ELSE
            cur_balance := cur_balance + amt;
        END IF;

        INSERT INTO transactions (txn_ref, account_id, txn_type, protocol, amount, balance_after,
                                   payee_name, merchant, category, remarks, status, created_at)
        VALUES (
            'TXN' || to_char(now(), 'YYYYMMDD') || LPAD(i::TEXT, 8, '0'),
            aid,
            txn_type,
            protocols[(random()*3)::INT + 1],
            amt,
            GREATEST(cur_balance, 0),
            merchants[m_idx],
            merchants[m_idx],
            categories[(random()*9)::INT + 1],
            CASE WHEN random() < 0.3 THEN 'Payment for ' || merchants[m_idx] ELSE NULL END,
            statuses[(random()*9)::INT + 1],
            now() - (random()*365 || ' days')::interval
        );

        UPDATE accounts SET balance = GREATEST(cur_balance, 0) WHERE id = aid;
    END LOOP;
END $$;

-- ---------- Investments: 500 FD + 500 RD ----------
DO $$
DECLARE
    user_ids BIGINT[];
    i INT;
    uid BIGINT;
    principal NUMERIC(16,2);
    rate NUMERIC(5,2);
    tenure INT;
    maturity NUMERIC(16,2);
    interest NUMERIC(16,2);
    start_dt DATE;
BEGIN
    SELECT array_agg(id) INTO user_ids FROM users WHERE role = 'CUSTOMER';

    FOR i IN 1..500 LOOP
        uid := user_ids[(random()*(array_length(user_ids,1)-1))::INT + 1];
        principal := (10000 + random()*490000)::NUMERIC(16,2);
        rate := 7.5;
        tenure := (ARRAY[6,12,18,24,36,60])[(random()*5)::INT + 1];
        interest := ROUND(principal * rate/100 * tenure/12, 2);
        maturity := principal + interest;
        start_dt := current_date - (random()*400)::INT;
        INSERT INTO investments (user_id, investment_type, principal_amount, interest_rate, tenure_months,
                                  maturity_amount, interest_earned, tax_deducted, start_date, maturity_date, status)
        VALUES (uid, 'FD', principal, rate, tenure, maturity, interest, ROUND(interest*0.1,2),
                start_dt, start_dt + (tenure || ' months')::interval,
                CASE WHEN start_dt + (tenure || ' months')::interval < current_date THEN 'MATURED' ELSE 'ACTIVE' END);
    END LOOP;

    FOR i IN 1..500 LOOP
        uid := user_ids[(random()*(array_length(user_ids,1)-1))::INT + 1];
        principal := (500 + random()*9500)::NUMERIC(16,2);
        rate := 7.5;
        tenure := (ARRAY[12,24,36,60])[(random()*3)::INT + 1];
        interest := ROUND(principal * tenure * rate/100 * (tenure+1)/24, 2);
        maturity := (principal * tenure) + interest;
        start_dt := current_date - (random()*400)::INT;
        INSERT INTO investments (user_id, investment_type, principal_amount, interest_rate, tenure_months,
                                  maturity_amount, interest_earned, tax_deducted, start_date, maturity_date, status)
        VALUES (uid, 'RD', principal, rate, tenure, maturity, interest, ROUND(interest*0.1,2),
                start_dt, start_dt + (tenure || ' months')::interval,
                CASE WHEN start_dt + (tenure || ' months')::interval < current_date THEN 'MATURED' ELSE 'ACTIVE' END);
    END LOOP;
END $$;

-- ---------- Loans (100) ----------
DO $$
DECLARE
    user_ids BIGINT[];
    loan_types TEXT[] := ARRAY['PERSONAL','HOME','CAR'];
    i INT;
    uid BIGINT;
    ltype TEXT;
    principal NUMERIC(16,2);
    rate NUMERIC(5,2);
    tenure INT;
    r NUMERIC;
    emi NUMERIC(16,2);
    disb DATE;
    months_paid INT;
    outstanding NUMERIC(16,2);
BEGIN
    SELECT array_agg(id) INTO user_ids FROM users WHERE role = 'CUSTOMER';
    FOR i IN 1..100 LOOP
        uid := user_ids[(random()*(array_length(user_ids,1)-1))::INT + 1];
        ltype := loan_types[(random()*2)::INT + 1];
        CASE ltype
            WHEN 'PERSONAL' THEN principal := (50000 + random()*450000)::NUMERIC(16,2); rate := 11.5; tenure := (ARRAY[12,24,36,48])[(random()*3)::INT+1];
            WHEN 'HOME' THEN principal := (1000000 + random()*9000000)::NUMERIC(16,2); rate := 8.5; tenure := (ARRAY[120,180,240,360])[(random()*3)::INT+1];
            ELSE principal := (200000 + random()*800000)::NUMERIC(16,2); rate := 9.5; tenure := (ARRAY[36,48,60,84])[(random()*3)::INT+1];
        END CASE;
        r := rate / 12 / 100;
        emi := ROUND(principal * r * POWER(1+r, tenure) / (POWER(1+r, tenure) - 1), 2);
        disb := current_date - (random()*600)::INT;
        months_paid := LEAST(tenure, GREATEST(0, (current_date - disb) / 30));
        outstanding := GREATEST(principal - (emi * months_paid * 0.6), 0)::NUMERIC(16,2);

        INSERT INTO loans (user_id, loan_type, principal_amount, interest_rate, tenure_months, emi_amount,
                            outstanding_balance, disbursed_date, next_emi_date, status)
        VALUES (uid, ltype, principal, rate, tenure, emi, outstanding, disb,
                date_trunc('month', current_date) + interval '1 month' + interval '4 days',
                CASE WHEN outstanding <= 0 THEN 'CLOSED' ELSE 'ACTIVE' END);
    END LOOP;
END $$;

-- ---------- Credit cards (for ~60% of customers) ----------
DO $$
DECLARE
    u RECORD;
    limit_amt NUMERIC(16,2);
    outstanding NUMERIC(16,2);
    card_id BIGINT;
    j INT;
    merchants TEXT[] := ARRAY['Amazon','Myntra','Swiggy','Zomato','BookMyShow','Uber','Decathlon','Croma','Apple Store','IKEA'];
    categories TEXT[] := ARRAY['Shopping','Food & Dining','Entertainment','Travel','Electronics'];
BEGIN
    FOR u IN SELECT id FROM users WHERE role = 'CUSTOMER' AND random() < 0.6 LOOP
        limit_amt := (50000 + random()*450000)::NUMERIC(16,2);
        outstanding := (0 + random()*limit_amt*0.4)::NUMERIC(16,2);
        INSERT INTO cards (user_id, card_number_masked, card_type, card_variant, credit_limit, outstanding,
                           minimum_due, bill_due_date, reward_points, expiry_date)
        VALUES (u.id, '**** **** **** ' || LPAD((random()*9999)::INT::TEXT,4,'0'),
                (ARRAY['VISA','MASTERCARD','RUPAY'])[(random()*2)::INT+1],
                (ARRAY['PLATINUM','GOLD','SIGNATURE','INFINITE'])[(random()*3)::INT+1],
                limit_amt, outstanding, ROUND(GREATEST(outstanding*0.05, 200),2),
                current_date + (5 + (random()*20)::INT),
                (random()*20000)::INT,
                current_date + interval '3 years')
        RETURNING id INTO card_id;

        FOR j IN 1..(5 + (random()*15)::INT) LOOP
            INSERT INTO card_transactions (card_id, merchant, category, amount, created_at)
            VALUES (card_id, merchants[(random()*9)::INT+1], categories[(random()*4)::INT+1],
                    (100 + random()*15000)::NUMERIC(16,2), now() - (random()*90 || ' days')::interval);
        END LOOP;
    END LOOP;
END $$;

-- ---------- Notifications (a handful per user) ----------
DO $$
DECLARE
    u RECORD;
    titles TEXT[] := ARRAY['Transaction Alert','Bill Due Reminder','Security Alert','Special Offer','Statement Generated'];
    types TEXT[] := ARRAY['TRANSACTION','BILL_REMINDER','SECURITY','PROMOTION','INFO'];
    j INT;
    idx INT;
BEGIN
    FOR u IN SELECT id FROM users LOOP
        FOR j IN 1..(3 + (random()*6)::INT) LOOP
            idx := (random()*4)::INT + 1;
            INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
            VALUES (u.id, titles[idx],
                    titles[idx] || ' - please review your account activity.',
                    types[idx], random() < 0.5, now() - (random()*60 || ' days')::interval);
        END LOOP;
    END LOOP;
END $$;

-- ---------- Login history sample ----------
INSERT INTO login_history (user_id, email_attempted, ip_address, device_info, status, created_at)
SELECT id, email, '103.21.' || (random()*255)::INT || '.' || (random()*255)::INT,
       (ARRAY['Chrome on Windows','Safari on macOS','Chrome on Android','Firefox on Linux'])[(random()*3)::INT+1],
       'SUCCESS', now() - (random()*90 || ' days')::interval
FROM users;
