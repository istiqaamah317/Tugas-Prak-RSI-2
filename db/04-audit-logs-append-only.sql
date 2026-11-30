
/*
  TUGAS 5 PRAKTIKUM RSI
  AUDIT LOG APPEND-ONLY

  AUDIT_LOGS hanya boleh ditambah dan dibaca.
  UPDATE dan DELETE akan ditolak.
*/

USE [review_kantin];
GO

CREATE OR ALTER TRIGGER dbo.TR_AUDIT_LOGS_AppendOnly
ON dbo.AUDIT_LOGS
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    THROW 50010, 'AUDIT_LOGS bersifat append-only.', 1;
END;
GO

-- Verifikasi trigger berhasil dibuat dan aktif.
SELECT
    name,
    is_disabled
FROM sys.triggers
WHERE name = 'TR_AUDIT_LOGS_AppendOnly'
  AND parent_id = OBJECT_ID(N'dbo.AUDIT_LOGS');
GO

-- Memberikan hak akses yang diperlukan untuk aplikasi.
IF DATABASE_PRINCIPAL_ID(N'ama') IS NULL
BEGIN
    THROW 50011, 'Database user ama tidak ditemukan.', 1;
END;
GO

GRANT SELECT, INSERT
ON OBJECT::dbo.AUDIT_LOGS
TO [ama];

DENY UPDATE, DELETE
ON OBJECT::dbo.AUDIT_LOGS
TO [ama];
GO