create table if not exists views_daily(day text not null, article text not null, total integer not null, primary key(day,article));
