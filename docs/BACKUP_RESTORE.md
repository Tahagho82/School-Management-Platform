# Disaster Recovery & Database Backup / Restore Runbook
## School Management SaaS — v1.1

> **Document Version:** 1.1.0  
> **Target Environment:** Production / Multi-Tenant PostgreSQL  
> **Target RPO (Recovery Point Objective):** < 15 minutes (with WAL archiving) / < 24 hours (with daily logical dumps)  
> **Target RTO (Recovery Time Objective):** < 30 minutes for logical restores / < 1 hour for full cluster rebuild  

---

## 1. Overview & Architecture

The School Management SaaS stores all institutional data (multi-school tenancies, user credentials, student profiles, academic courses, grades, exams, submissions, study plans, and audit logs) within a primary PostgreSQL database.

This runbook defines:
1. **Automated Backup Policies** (Logical Dumps + Write-Ahead Log archiving).
2. **Storage and Offsite Retention Guidelines**.
3. **Point-In-Time Recovery (PITR)** architecture.
4. **Step-by-Step Restoration Procedures** (Full, Partial, and Staging drills).
5. **Periodic Verification & Disaster Recovery Drills**.

---

## 2. Backup Strategy & Schedules

| Backup Type | Tool / Mechanism | Frequency | Retention | Storage Destination |
| :--- | :--- | :--- | :--- | :--- |
| **Logical Snapshot** | `pg_dump` (Custom directory format `-Fd -Z 6`) | Daily at 02:00 UTC | 30 days | Encrypted S3 Bucket (Glacier transition after 14 days) |
| **Continuous Archiving (WAL)** | `pgBackRest` or `wal-g` / PostgreSQL `archive_command` | Continuous (every 16MB or 5 mins) | 7 days | Primary Offsite Object Storage |
| **Weekly Master Image** | Full cluster basebackup (`pg_basebackup`) | Sunday at 01:00 UTC | 12 weeks | Offsite Encrypted Cold Storage |
| **Schema-Only Dump** | `pg_dump --schema-only` | Triggered on CI/CD migration | Indefinite | Git repository / Artifact release bundle |

---

## 3. Automated Daily Logical Backup Procedure

### Script: `scripts/backup-db.sh`
```bash
#!/usr/bin/env bash
set -euo pipefail

TIMESTAMP=$(date -u +"%Y%m%d_%H%M%SZ")
BACKUP_DIR="/var/backups/postgres"
DB_NAME="${POSTGRES_DB:-school_management}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_HOST="${POSTGRES_HOST:-localhost}"
DB_PORT="${POSTGRES_PORT:-5432}"
TARGET_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"

echo "Starting logical backup of ${DB_NAME} at ${TIMESTAMP}..."

# Dump in PostgreSQL custom binary format with level 6 compression
PGPASSWORD="${POSTGRES_PASSWORD}" pg_dump \
  -h "${DB_HOST}" \
  -p "${DB_PORT}" \
  -U "${DB_USER}" \
  -d "${DB_NAME}" \
  -F c \
  -b \
  -v \
  -f "${TARGET_FILE}"

# Calculate SHA256 checksum
sha256sum "${TARGET_FILE}" > "${TARGET_FILE}.sha256"

echo "Backup completed successfully: ${TARGET_FILE}"
```

---

## 4. Point-In-Time Recovery (PITR) Setup

To support granular recovery to an exact minute before an accidental drop or corruption:

### `postgresql.conf` Requirements:
```ini
wal_level = replica
archive_mode = on
archive_command = 'test ! -f /mnt/wal_archive/%f && cp %p /mnt/wal_archive/%f'
archive_timeout = 300
```

### Performing PITR:
1. Stop the target PostgreSQL service:
   ```bash
   systemctl stop postgresql
   ```
2. Clear the corrupted data directory:
   ```bash
   rm -rf /var/lib/postgresql/data/*
   ```
3. Restore base backup to the data directory:
   ```bash
   tar -xvf base_backup.tar.gz -C /var/lib/postgresql/data/
   ```
4. Create `recovery.signal` in `/var/lib/postgresql/data/`:
   ```bash
   touch /var/lib/postgresql/data/recovery.signal
   ```
5. Add recovery parameters in `postgresql.conf` or `postgresql.auto.conf`:
   ```ini
   restore_command = 'cp /mnt/wal_archive/%f %p'
   recovery_target_time = '2026-09-16 14:30:00 UTC'
   recovery_target_action = 'promote'
   ```
6. Start PostgreSQL service and monitor logs:
   ```bash
   systemctl start postgresql
   journalctl -u postgresql -f
   ```

---

## 5. Standard Database Restoration Procedure

### 5.1 Verification of Integrity
Before restoring any dump file, always verify the SHA-256 checksum:
```bash
sha256sum -c school_management_20260916_020000Z.dump.sha256
```

### 5.2 Restore to a Fresh or Staging Database (Recommended Drill)
Never restore directly over production without testing in an isolated instance:

```bash
# 1. Create temporary database
createdb -h localhost -p 5432 -U postgres school_management_restore_test

# 2. Restore using pg_restore with multiple parallel jobs (-j 4)
pg_restore \
  -h localhost \
  -p 5432 \
  -U postgres \
  -d school_management_restore_test \
  -v \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  -j 4 \
  school_management_20260916_020000Z.dump
```

### 5.3 Post-Restore Verification Checklist
Run the verification query suite to ensure relational and index consistency:

```sql
-- 1. Check Row Counts Across Core Tenancy Tables
SELECT 'Schools' AS entity, COUNT(*) FROM "School"
UNION ALL
SELECT 'Users', COUNT(*) FROM "User"
UNION ALL
SELECT 'Classes', COUNT(*) FROM "Class"
UNION ALL
SELECT 'Assignments', COUNT(*) FROM "Assignment"
UNION ALL
SELECT 'Exams', COUNT(*) FROM "Exam"
UNION ALL
SELECT 'Submissions', COUNT(*) FROM "Submission";

-- 2. Verify Index Health
SELECT
    relname AS table_name,
    indexrelname AS index_name,
    idx_scan AS number_of_scans
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- 3. Execute VACUUM ANALYZE to refresh query planner statistics
VACUUM ANALYZE;
```

---

## 6. Disaster Recovery Drills & Testing Cadence

1. **Automated Restore Verification (Weekly):**
   - CI/CD nightly pipeline pulls the latest daily logical dump and restores it into a transient test container.
   - Executes `npx prisma migrate status` to ensure all migrations match the schema.
   - Executes smoke tests (`test-phase9.js`) against the restored database.
2. **Manual Failover Drill (Quarterly):**
   - Staging environment simulated database node failure.
   - Operator restores from cold storage within RTO target (< 30 minutes).
   - Sign-off by lead engineer and recorded in compliance audit log.

---

## 7. Emergency Escalation & Contacts

- **Lead DevOps / SRE:** Primary on-call pager
- **Security Lead:** Incident notification if restore is due to security breach / ransomware
- **Data Protection Officer (DPO):** Breach notification protocol under statutory compliance (< 72 hours)
