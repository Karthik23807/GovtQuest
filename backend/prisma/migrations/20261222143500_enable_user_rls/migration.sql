-- Enable Row Level Security (no public policies; server connects via Prisma/postgres credentials)
ALTER TABLE "public"."User" ENABLE ROW LEVEL SECURITY;
