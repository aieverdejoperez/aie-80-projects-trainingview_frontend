// Re-export of the existing class-name merger.
// During the migration the canonical location moves to `shared/utils/`; legacy
// imports under `@/lib/utils/cn` keep working until PR #12 deletes them.

export { cn } from '@/lib/utils/cn';
