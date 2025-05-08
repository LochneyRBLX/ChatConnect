-- Create message_reactions table
CREATE TABLE IF NOT EXISTS "message_reactions" (
  "id" SERIAL PRIMARY KEY,
  "message_id" INTEGER NOT NULL,
  "user_id" INTEGER NOT NULL,
  "emoji" TEXT NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("message_id") REFERENCES "messages" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE
);

-- Add indexes for faster lookups
CREATE INDEX IF NOT EXISTS "message_reactions_message_id_idx" ON "message_reactions" ("message_id");
CREATE INDEX IF NOT EXISTS "message_reactions_user_id_idx" ON "message_reactions" ("user_id");

-- Add uniqueness constraint to prevent duplicate reactions
CREATE UNIQUE INDEX IF NOT EXISTS "unique_user_message_emoji" ON "message_reactions" ("message_id", "user_id", "emoji");