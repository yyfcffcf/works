export const schema = `
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,title TEXT,updated INTEGER);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,session TEXT REFERENCES sessions(id) ON DELETE CASCADE,role TEXT,content TEXT);
CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,session TEXT REFERENCES sessions(id) ON DELETE CASCADE,model TEXT,status TEXT);
CREATE TABLE IF NOT EXISTS run_events(seq INTEGER PRIMARY KEY,run TEXT REFERENCES runs(id) ON DELETE CASCADE,payload TEXT);
CREATE INDEX IF NOT EXISTS event_index ON run_events(run,seq);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
CREATE TABLE IF NOT EXISTS approvals(id TEXT PRIMARY KEY,run TEXT REFERENCES runs(id) ON DELETE CASCADE,path TEXT,status TEXT);
UPDATE runs SET status='interrupted' WHERE status='running';
UPDATE approvals SET status='expired' WHERE status='pending';`;
