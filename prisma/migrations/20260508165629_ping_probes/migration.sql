-- CreateTable
CREATE TABLE "PingProbe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "datacenterId" TEXT NOT NULL,
    "targetIp" TEXT NOT NULL,
    "checkedAt" DATETIME NOT NULL,
    "success" BOOLEAN NOT NULL,
    "latencyMs" REAL
);

-- CreateIndex
CREATE INDEX "PingProbe_datacenterId_targetIp_checkedAt_idx" ON "PingProbe"("datacenterId", "targetIp", "checkedAt");

-- CreateIndex
CREATE INDEX "PingProbe_checkedAt_idx" ON "PingProbe"("checkedAt");
