-- CreateTable
CREATE TABLE "LoginAttempt" (
    "ip" TEXT NOT NULL PRIMARY KEY,
    "echecs" INTEGER NOT NULL DEFAULT 0,
    "fenetreDebut" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bloqueJusqua" DATETIME,
    "updatedAt" DATETIME NOT NULL
);
