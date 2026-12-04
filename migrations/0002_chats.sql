-- Which chat a question belongs to (WEB-22), so /stats/ can show a
-- conversation together. Made by the browser for the conversation and
-- dropped when the visitor clears it (public/js/assistant.js). Older
-- questions have none and are grouped by their visit instead.
ALTER TABLE questions ADD COLUMN chat TEXT;
CREATE INDEX questions_chat ON questions (chat);
