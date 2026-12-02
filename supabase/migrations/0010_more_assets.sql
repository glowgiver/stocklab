-- StockLab 0010: mehr Wertpapiere (10 Aktien + 9 ETFs dazu = 18 Aktien, 10 ETFs). Nur ASCII.
-- WICHTIG: erst ausfuehren, wenn das Google-Skript die neuen Symbole schon protokolliert hat
-- (sonst blockiert die Abrechnung, bis die Kurse da sind). Kann gefahrlos zweimal laufen.

insert into assets (symbol, name, kind, sector, description, base_price, volatility, drift) values
 ('JPM',  'JPMorgan Chase',      'stock', 'Banking',            'Largest US bank: loans, deposits and investment banking.',            300.00, 0.0140, 0.00030),
 ('XOM',  'Exxon Mobil',         'stock', 'Energy',             'Oil and gas producer; its profits follow the oil price.',             110.00, 0.0140, 0.00020),
 ('JNJ',  'Johnson & Johnson',   'stock', 'Healthcare',         'Medicines and medical devices sold worldwide.',                       160.00, 0.0090, 0.00020),
 ('BA',   'Boeing',              'stock', 'Aerospace',          'Aircraft maker with long production cycles and strict safety rules.', 180.00, 0.0230, 0.00020),
 ('WMT',  'Walmart',             'stock', 'Retail',             'Largest US retailer: groceries and discount goods.',                   95.00, 0.0110, 0.00030),
 ('NEE',  'NextEra Energy',      'stock', 'Utilities',          'Electricity utility and large wind and solar operator.',               80.00, 0.0130, 0.00025),
 ('NVDA', 'NVIDIA',              'stock', 'Semiconductors',     'Computer chips for graphics and artificial intelligence.',            140.00, 0.0300, 0.00045),
 ('NFLX', 'Netflix',             'stock', 'Streaming',          'Subscription video streaming in almost every country.',               900.00, 0.0200, 0.00035),
 ('VZ',   'Verizon',             'stock', 'Telecommunications', 'Mobile phone and broadband network operator.',                         42.00, 0.0100, 0.00015),
 ('O',    'Realty Income',       'stock', 'Real estate',        'Owns thousands of rented shops and pays rent-based dividends monthly.', 58.00, 0.0110, 0.00020),
 ('SPY',  'SPDR S&P 500 ETF',                    'etf', 'Index fund',    'The 500 largest US companies in one fund.',                                  600.00, 0.0, 0.0),
 ('QQQ',  'Invesco QQQ (Nasdaq 100)',            'etf', 'Index fund',    'The 100 largest Nasdaq companies, heavy on technology.',                     520.00, 0.0, 0.0),
 ('EEM',  'iShares MSCI Emerging Markets ETF',   'etf', 'Index fund',    'Companies from emerging economies such as China, India and Brazil.',          45.00, 0.0, 0.0),
 ('VGK',  'Vanguard FTSE Europe ETF',            'etf', 'Index fund',    'Large European companies in one fund.',                                       70.00, 0.0, 0.0),
 ('GLD',  'SPDR Gold Shares',                    'etf', 'Commodity',     'Follows the gold price; holds no company shares.',                           240.00, 0.0, 0.0),
 ('TLT',  'iShares 20+ Year Treasury Bond ETF',  'etf', 'Bonds',         'Long-term US government bonds; prices fall when interest rates rise.',        90.00, 0.0, 0.0),
 ('VNQ',  'Vanguard Real Estate ETF',            'etf', 'Real estate',   'US real estate companies such as office, housing and storage.',               90.00, 0.0, 0.0),
 ('ICLN', 'iShares Global Clean Energy ETF',     'etf', 'Energy',        'Companies in wind, solar and other clean energy.',                            13.00, 0.0, 0.0),
 ('XLV',  'Health Care Select Sector SPDR',      'etf', 'Healthcare',    'Large US health care companies in one fund.',                                140.00, 0.0, 0.0)
on conflict (symbol) do nothing;
