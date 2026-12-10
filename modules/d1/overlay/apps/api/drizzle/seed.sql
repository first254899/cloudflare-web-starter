INSERT INTO items (id, owner_id, title, completed)
VALUES ('starter-first-item', 'starter-demo', 'Try the local database', 0)
ON CONFLICT(id) DO NOTHING;
